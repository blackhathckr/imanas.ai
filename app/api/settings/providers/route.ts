/**
 * Providers API
 *
 * GET /api/settings/providers - Get user's configured providers with available models
 */

import { NextResponse } from 'next/server';
import { prisma } from '@/lib/db/prisma';
import { auth } from '@/lib/auth/auth-options';
import { AVAILABLE_MODELS, DEFAULT_MODELS, AIProvider } from '@/lib/ai/providers';

// ============================================================================
// Types
// ============================================================================

interface ProviderInfo {
  id: AIProvider;
  name: string;
  icon: string;
  models: string[];
  defaultModel: string;
}

const PROVIDER_INFO: Record<AIProvider, Omit<ProviderInfo, 'models' | 'defaultModel'>> = {
  mistral: { id: 'mistral', name: 'Mistral AI', icon: '🌀' },
  openai: { id: 'openai', name: 'OpenAI', icon: '🤖' },
  anthropic: { id: 'anthropic', name: 'Anthropic', icon: '🧠' },
  google: { id: 'google', name: 'Google AI', icon: '✨' },
};

// ============================================================================
// GET /api/settings/providers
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

    // Get user's configured API keys
    const apiKeys = await prisma.aPIKeyConfig.findMany({
      where: {
        psychiatristId: session.user.id,
        isActive: true,
      },
      select: { provider: true },
    });

    const configuredProviders = apiKeys.map(k => k.provider as AIProvider);

    // Get user's preferences
    const preferences = await prisma.userAIPreferences.findUnique({
      where: { psychiatristId: session.user.id },
    });

    // Build provider info with models
    const providers: ProviderInfo[] = configuredProviders.map(provider => ({
      ...PROVIDER_INFO[provider],
      models: AVAILABLE_MODELS[provider],
      defaultModel: DEFAULT_MODELS[provider],
    }));

    return NextResponse.json({
      providers,
      preferences: {
        chatProvider: preferences?.chatProvider || null,
        chatModel: preferences?.chatModel || null,
        summaryProvider: preferences?.summaryProvider || null,
        summaryModel: preferences?.summaryModel || null,
      },
    });
  } catch (error) {
    console.error('Error fetching providers:', error);
    return NextResponse.json(
      { error: 'Failed to fetch providers' },
      { status: 500 }
    );
  }
}
