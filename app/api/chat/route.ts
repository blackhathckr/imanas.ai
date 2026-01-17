/**
 * AI Chat API with Streaming
 *
 * Uses Vercel AI SDK for multi-provider streaming chat.
 * Supports: Mistral, OpenAI, Anthropic, Google
 */

import { streamText } from 'ai';
import { prisma } from '@/lib/db/prisma';
import { auth } from '@/lib/auth/auth-options';
import { getUserProviderForPurpose, getProviderByName, getLanguageModel, trackTokenUsage, AIProvider } from '@/lib/ai/providers';
import { searchAll, buildRAGContext } from '@/lib/ai/rag-search';
import { queryWithSqlAgent } from '@/lib/ai/sql-agent';

// ============================================================================
// System Prompt
// ============================================================================

const SYSTEM_PROMPT = `You are an AI assistant for Dr. {doctorName}, a psychiatrist.

IMPORTANT: You have been given DATABASE QUERY RESULTS below. These are REAL results from the doctor's practice database. You MUST use this data to answer the question. Do NOT say you don't have access - the data is provided below.

{context}

INSTRUCTIONS:
1. READ the data above carefully
2. Answer the doctor's question using ONLY the provided data
3. If the data shows results, report them clearly with names and details
4. If the data shows "No results found", say that clearly
5. Format with markdown for readability
6. NEVER say "I don't have access" or "I can't help" - the data IS provided above`;

// ============================================================================
// POST /api/chat - Streaming Chat
// ============================================================================

export async function POST(request: Request) {
  try {
    const session = await auth();

    if (!session?.user) {
      return new Response('Unauthorized', { status: 401 });
    }

    if (session.user.role !== 'PSYCHIATRIST') {
      return new Response('Forbidden', { status: 403 });
    }

    const { messages, sessionId, provider: requestProvider, model: requestModel } = await request.json();
    const lastMessage = messages[messages.length - 1];

    if (!lastMessage || lastMessage.role !== 'user') {
      return new Response('Invalid message', { status: 400 });
    }

    // Get user's AI provider configuration
    // If user selected a specific provider/model in UI, use that; otherwise use preferences
    let providerConfig;
    if (requestProvider) {
      providerConfig = await getProviderByName(
        session.user.id,
        requestProvider as AIProvider,
        requestModel
      );
    } else {
      providerConfig = await getUserProviderForPurpose(session.user.id, 'chat');
    }

    if (!providerConfig) {
      return new Response(
        JSON.stringify({
          error: 'No API key configured',
          message: 'Please add an API key in Settings to use the AI Assistant.',
        }),
        {
          status: 400,
          headers: { 'Content-Type': 'application/json' }
        }
      );
    }

    // Get or create chat session
    let chatSession;
    if (sessionId) {
      chatSession = await prisma.chatSession.findFirst({
        where: { id: sessionId, psychiatristId: session.user.id },
      });
    }

    if (!chatSession) {
      chatSession = await prisma.chatSession.create({
        data: {
          psychiatristId: session.user.id,
          title: lastMessage.content.slice(0, 100),
        },
      });
    }

    // Save user message
    await prisma.chatMessage.create({
      data: {
        sessionId: chatSession.id,
        role: 'user',
        content: lastMessage.content,
      },
    });

    // Get the language model
    const model = getLanguageModel(providerConfig);

    let context = '';
    let sqlExecuted = false;
    let sqlQuery = '';

    // ALWAYS search RAG first (knowledge base + summaries)
    const searchResults = await searchAll(lastMessage.content, session.user.id, {
      limit: 5,
      includeKnowledge: true,
    });

    // Combine consultation and knowledge results for context
    const allResults = [...searchResults.consultations, ...searchResults.knowledge];

    // Build RAG context from knowledge base and summaries
    if (allResults.length > 0) {
      context = buildRAGContext(allResults);
      console.log('[RAG] Found', allResults.length, 'relevant documents/summaries');
    }

    // Add patient info to context
    if (searchResults.patients.length > 0) {
      context += '\n\n=== MATCHING PATIENTS ===\n' +
        searchResults.patients
          .map((p) => `- ${p.name} (${p.phone})${p.diagnosis ? ` - ${p.diagnosis}` : ''}${p.lastVisit ? ` - Last visit: ${p.lastVisit.toLocaleDateString()}` : ''}`)
          .join('\n');
    }

    // ALSO use SQL Agent for patient-specific database questions
    try {
      console.log('[SQL Agent] Processing question:', lastMessage.content);

      const sqlResult = await queryWithSqlAgent(
        lastMessage.content,
        session.user.id,
        providerConfig
      );

      console.log('[SQL Agent] Result:', sqlResult.success, 'Answer length:', sqlResult.answer?.length);

      if (sqlResult.success && sqlResult.answer) {
        sqlExecuted = true;
        sqlQuery = sqlResult.sql || '';
        // Append SQL results to existing context (don't replace RAG results)
        context += '\n\n=== DATABASE QUERY RESULTS ===\n';
        context += `Question: ${lastMessage.content}\n\n`;
        context += `Answer from database: ${sqlResult.answer}\n`;
        console.log('[SQL Agent] Context appended, total length:', context.length);
      } else if (sqlResult.error) {
        console.warn('[SQL Agent] Query failed:', sqlResult.error);
      }
    } catch (error) {
      console.error('[SQL Agent] Error:', error);
    }

    console.log('[Chat] SQL executed:', sqlExecuted, 'RAG results:', allResults.length, 'Context length:', context.length);

    // Build system prompt with context
    const systemPrompt = SYSTEM_PROMPT
      .replace('{doctorName}', `${session.user.firstName} ${session.user.lastName}`)
      .replace('{context}', context);

    // Stream the response
    const result = streamText({
      model,
      system: systemPrompt,
      messages: messages.map((m: { role: string; content: string }) => ({
        role: m.role as 'user' | 'assistant',
        content: m.content,
      })),
      onFinish: async ({ text, usage }) => {
        // AI SDK v6 uses inputTokens/outputTokens instead of promptTokens/completionTokens
        const inputTokens = usage.inputTokens ?? 0;
        const outputTokens = usage.outputTokens ?? 0;
        const totalTokens = inputTokens + outputTokens;

        // Save assistant message
        await prisma.chatMessage.create({
          data: {
            sessionId: chatSession!.id,
            role: 'assistant',
            content: text,
            tokenCount: totalTokens,
            metadata: {
              sqlExecuted,
              sqlQuery: sqlExecuted ? sqlQuery : undefined,
            },
          },
        });

        // Track token usage
        if (totalTokens > 0) {
          await trackTokenUsage(
            session.user!.id,
            providerConfig.provider,
            providerConfig.model || 'default',
            inputTokens,
            outputTokens,
            'chat'
          );
        }

        // Update session
        await prisma.chatSession.update({
          where: { id: chatSession!.id },
          data: { updatedAt: new Date() },
        });
      },
    });

    // Return streaming response with session ID in header
    return result.toTextStreamResponse({
      headers: {
        'X-Session-Id': chatSession.id,
      },
    });
  } catch (error) {
    console.error('Chat API error:', error);
    return new Response(
      JSON.stringify({ error: 'Failed to process message' }),
      { status: 500, headers: { 'Content-Type': 'application/json' } }
    );
  }
}

// ============================================================================
// GET /api/chat - Get Sessions/Messages
// ============================================================================

export async function GET(request: Request) {
  try {
    const session = await auth();

    if (!session?.user) {
      return new Response('Unauthorized', { status: 401 });
    }

    if (session.user.role !== 'PSYCHIATRIST') {
      return new Response('Forbidden', { status: 403 });
    }

    const { searchParams } = new URL(request.url);
    const sessionId = searchParams.get('sessionId');

    if (sessionId) {
      // Get specific session with messages
      const chatSession = await prisma.chatSession.findFirst({
        where: { id: sessionId, psychiatristId: session.user.id },
        include: {
          messages: { orderBy: { createdAt: 'asc' } },
        },
      });

      if (!chatSession) {
        return new Response('Session not found', { status: 404 });
      }

      return Response.json(chatSession);
    }

    // Get all sessions
    const sessions = await prisma.chatSession.findMany({
      where: { psychiatristId: session.user.id },
      orderBy: { updatedAt: 'desc' },
      take: 20,
      include: {
        _count: { select: { messages: true } },
      },
    });

    return Response.json({ sessions });
  } catch (error) {
    console.error('Error fetching chat:', error);
    return new Response('Failed to fetch chat', { status: 500 });
  }
}

// ============================================================================
// DELETE /api/chat - Delete Session
// ============================================================================

export async function DELETE(request: Request) {
  try {
    const session = await auth();

    if (!session?.user) {
      return new Response('Unauthorized', { status: 401 });
    }

    const { searchParams } = new URL(request.url);
    const sessionId = searchParams.get('sessionId');

    if (!sessionId) {
      return new Response('Session ID required', { status: 400 });
    }

    await prisma.chatSession.deleteMany({
      where: { id: sessionId, psychiatristId: session.user.id },
    });

    return new Response('Deleted', { status: 200 });
  } catch (error) {
    console.error('Error deleting session:', error);
    return new Response('Failed to delete', { status: 500 });
  }
}
