/**
 * Knowledge Base Processing API
 *
 * POST /api/knowledge-base/process - Trigger embedding job processing
 * POST /api/knowledge-base/process/queue-all - Queue all unembedded content
 */

import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@/lib/auth/auth-options';
import {
  processEmbeddingJobs,
  queueAllUnembeddedSummaries,
  queueAllUnembeddedDocuments,
  embedSummary,
} from '@/lib/ai/embedding-service';
import { getUserEmbeddingConfig } from '@/lib/ai/embeddings';
import { prisma } from '@/lib/db/prisma';

// ============================================================================
// POST /api/knowledge-base/process
// ============================================================================

export async function POST(request: NextRequest) {
  try {
    const session = await auth();

    if (!session?.user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    if (session.user.role !== 'PSYCHIATRIST') {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }

    const body = await request.json().catch(() => ({}));
    const action = body.action || 'process';

    // Get user's embedding configuration (supports Mistral and OpenAI)
    const embeddingConfig = await getUserEmbeddingConfig(session.user.id);

    if (!embeddingConfig) {
      return NextResponse.json(
        { error: 'No embedding provider configured. Please add a Mistral or OpenAI API key in Settings.' },
        { status: 400 }
      );
    }

    // Embed all summaries directly (not just queue)
    if (action === 'embed-summaries') {
      const summaries = await prisma.$queryRaw<Array<{ id: string }>>`
        SELECT cs.id
        FROM consultation_summaries cs
        JOIN consultations c ON cs."consultationId" = c.id
        WHERE c."psychiatristId" = ${session.user.id}
        AND cs.embedding IS NULL
      `;

      const results = [];
      for (const summary of summaries) {
        const result = await embedSummary(summary.id, embeddingConfig);
        results.push(result);
      }

      const successful = results.filter(r => r.success).length;
      return NextResponse.json({
        success: true,
        total: summaries.length,
        embedded: successful,
        failed: summaries.length - successful,
      });
    }

    if (action === 'queue-all') {
      // Queue all unembedded content
      const [summariesQueued, documentsQueued] = await Promise.all([
        queueAllUnembeddedSummaries(session.user.id),
        queueAllUnembeddedDocuments(session.user.id),
      ]);

      return NextResponse.json({
        success: true,
        queued: {
          summaries: summariesQueued,
          documents: documentsQueued,
        },
      });
    }

    // Process pending jobs
    const limit = body.limit || 10;
    const results = await processEmbeddingJobs(Math.min(limit, 50), embeddingConfig);

    return NextResponse.json({
      success: true,
      processed: results.length,
      results: results.map((r) => ({
        entityType: r.entityType,
        entityId: r.entityId,
        success: r.success,
        error: r.error,
      })),
    });
  } catch (error) {
    console.error('Processing error:', error);
    return NextResponse.json(
      { error: 'Failed to process jobs' },
      { status: 500 }
    );
  }
}
