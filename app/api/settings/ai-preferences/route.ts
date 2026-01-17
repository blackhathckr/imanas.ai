/**
 * AI Preferences API
 *
 * GET /api/settings/ai-preferences - Get user's AI preferences
 * PUT /api/settings/ai-preferences - Update preferences
 */

import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/db/prisma';
import { auth } from '@/lib/auth/auth-options';
import { z } from 'zod';

// ============================================================================
// Schema
// ============================================================================

const updatePreferencesSchema = z.object({
  chatProvider: z.enum(['openai', 'anthropic', 'mistral', 'google']).nullable().optional(),
  chatModel: z.string().nullable().optional(),
  summaryProvider: z.enum(['openai', 'anthropic', 'mistral', 'google']).nullable().optional(),
  summaryModel: z.string().nullable().optional(),
  embeddingProvider: z.enum(['openai', 'mistral']).nullable().optional(),
});

// ============================================================================
// GET /api/settings/ai-preferences
// ============================================================================

export async function GET() {
  try {
    const session = await auth();

    if (!session?.user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    if (session.user.role !== 'PSYCHIATRIST') {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }

    // Get preferences
    const preferences = await prisma.userAIPreferences.findUnique({
      where: { psychiatristId: session.user.id },
    });

    // Get configured API keys to know which providers are available
    const apiKeys = await prisma.aPIKeyConfig.findMany({
      where: {
        psychiatristId: session.user.id,
        isActive: true,
      },
      select: {
        provider: true,
        model: true,
      },
    });

    const configuredProviders = apiKeys.map(k => k.provider);

    return NextResponse.json({
      preferences: preferences || {
        chatProvider: null,
        chatModel: null,
        summaryProvider: null,
        summaryModel: null,
        embeddingProvider: null,
      },
      configuredProviders,
      // Available embedding providers (only these support embeddings)
      embeddingProviders: configuredProviders.filter(p => ['openai', 'mistral'].includes(p)),
    });
  } catch (error) {
    console.error('Error fetching AI preferences:', error);
    return NextResponse.json(
      { error: 'Failed to fetch preferences' },
      { status: 500 }
    );
  }
}

// ============================================================================
// PUT /api/settings/ai-preferences
// ============================================================================

export async function PUT(request: NextRequest) {
  try {
    const session = await auth();

    if (!session?.user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    if (session.user.role !== 'PSYCHIATRIST') {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }

    const body = await request.json();
    const validated = updatePreferencesSchema.parse(body);

    // Verify that selected providers have API keys configured
    const apiKeys = await prisma.aPIKeyConfig.findMany({
      where: {
        psychiatristId: session.user.id,
        isActive: true,
      },
      select: { provider: true },
    });
    const configuredProviders = apiKeys.map(k => k.provider);

    // Validate chat provider
    if (validated.chatProvider && !configuredProviders.includes(validated.chatProvider)) {
      return NextResponse.json(
        { error: `No API key configured for ${validated.chatProvider}` },
        { status: 400 }
      );
    }

    // Validate summary provider
    if (validated.summaryProvider && !configuredProviders.includes(validated.summaryProvider)) {
      return NextResponse.json(
        { error: `No API key configured for ${validated.summaryProvider}` },
        { status: 400 }
      );
    }

    // Validate embedding provider
    if (validated.embeddingProvider && !configuredProviders.includes(validated.embeddingProvider)) {
      return NextResponse.json(
        { error: `No API key configured for ${validated.embeddingProvider}` },
        { status: 400 }
      );
    }

    // Upsert preferences
    const preferences = await prisma.userAIPreferences.upsert({
      where: { psychiatristId: session.user.id },
      create: {
        psychiatristId: session.user.id,
        ...validated,
      },
      update: validated,
    });

    return NextResponse.json({ preferences });
  } catch (error) {
    console.error('Error updating AI preferences:', error);

    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { error: 'Validation failed', details: error.issues },
        { status: 400 }
      );
    }

    return NextResponse.json(
      { error: 'Failed to update preferences' },
      { status: 500 }
    );
  }
}
