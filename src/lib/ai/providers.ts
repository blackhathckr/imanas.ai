/**
 * AI Provider Configuration
 *
 * Multi-provider support using Vercel AI SDK.
 * Supports: Mistral, OpenAI, Anthropic, Google
 */

import { createMistral } from '@ai-sdk/mistral';
import { createOpenAI } from '@ai-sdk/openai';
import { createAnthropic } from '@ai-sdk/anthropic';
import { createGoogleGenerativeAI } from '@ai-sdk/google';
import { LanguageModel } from 'ai';
import { prisma } from '@/lib/db/prisma';

// ============================================================================
// Types
// ============================================================================

export type AIProvider = 'mistral' | 'openai' | 'anthropic' | 'google';

export interface ProviderConfig {
  provider: AIProvider;
  apiKey: string;
  model?: string;
}

export interface ProviderModels {
  mistral: string[];
  openai: string[];
  anthropic: string[];
  google: string[];
}

// ============================================================================
// Available Models
// ============================================================================

export const AVAILABLE_MODELS: ProviderModels = {
  mistral: [
    'mistral-large-latest',
    'mistral-medium-latest',
    'mistral-small-latest',
    'open-mistral-7b',
    'open-mixtral-8x7b',
    'open-mixtral-8x22b',
  ],
  openai: [
    'gpt-4o',
    'gpt-4o-mini',
    'gpt-4-turbo',
    'gpt-4',
    'gpt-3.5-turbo',
  ],
  anthropic: [
    'claude-3-5-sonnet-latest',
    'claude-3-5-haiku-latest',
    'claude-3-opus-latest',
  ],
  google: [
    'gemini-1.5-pro',
    'gemini-1.5-flash',
    'gemini-pro',
  ],
};

export const DEFAULT_MODELS: Record<AIProvider, string> = {
  mistral: 'mistral-small-latest',
  openai: 'gpt-4o-mini',
  anthropic: 'claude-3-5-haiku-latest',
  google: 'gemini-1.5-flash',
};

// ============================================================================
// Provider Factory
// ============================================================================

export function getLanguageModel(config: ProviderConfig): LanguageModel {
  const { provider, apiKey, model } = config;
  const modelId = model || DEFAULT_MODELS[provider];

  switch (provider) {
    case 'mistral': {
      const mistral = createMistral({ apiKey });
      return mistral(modelId);
    }
    case 'openai': {
      const openai = createOpenAI({ apiKey });
      return openai(modelId);
    }
    case 'anthropic': {
      const anthropic = createAnthropic({ apiKey });
      return anthropic(modelId);
    }
    case 'google': {
      const google = createGoogleGenerativeAI({ apiKey });
      return google(modelId);
    }
    default:
      throw new Error(`Unsupported provider: ${provider}`);
  }
}

// ============================================================================
// Get User's Active Provider
// ============================================================================

export type ProviderPurpose = 'chat' | 'summary';

/**
 * Get user's configured API keys
 */
async function getUserApiKeys(userId: string): Promise<Map<AIProvider, string>> {
  const apiKeys = await prisma.aPIKeyConfig.findMany({
    where: {
      psychiatristId: userId,
      isActive: true,
    },
  });

  const keyMap = new Map<AIProvider, string>();
  for (const key of apiKeys) {
    keyMap.set(key.provider as AIProvider, decryptApiKey(key.encryptedKey));
  }

  return keyMap;
}

/**
 * Get user's AI preferences
 */
async function getUserPreferences(userId: string) {
  return prisma.userAIPreferences.findUnique({
    where: { psychiatristId: userId },
  });
}

/**
 * Get provider config for a specific purpose (chat or summary)
 * Respects user preferences if set, otherwise falls back to first available
 */
export async function getUserProviderForPurpose(
  userId: string,
  purpose: ProviderPurpose
): Promise<ProviderConfig | null> {
  const [apiKeys, preferences] = await Promise.all([
    getUserApiKeys(userId),
    getUserPreferences(userId),
  ]);

  // Determine preferred provider and model based on purpose
  let preferredProvider: AIProvider | null = null;
  let preferredModel: string | null = null;

  if (preferences) {
    if (purpose === 'chat') {
      preferredProvider = preferences.chatProvider as AIProvider | null;
      preferredModel = preferences.chatModel;
    } else if (purpose === 'summary') {
      preferredProvider = preferences.summaryProvider as AIProvider | null;
      preferredModel = preferences.summaryModel;
    }
  }

  // If preferred provider is set and has an API key, use it
  if (preferredProvider && apiKeys.has(preferredProvider)) {
    return {
      provider: preferredProvider,
      apiKey: apiKeys.get(preferredProvider)!,
      model: preferredModel || undefined,
    };
  }

  // Fall back to first available API key
  if (apiKeys.size > 0) {
    // Priority order: mistral, openai, anthropic, google
    const priorityOrder: AIProvider[] = ['mistral', 'openai', 'anthropic', 'google'];
    for (const provider of priorityOrder) {
      if (apiKeys.has(provider)) {
        return {
          provider,
          apiKey: apiKeys.get(provider)!,
        };
      }
    }
    // Just use first available if none in priority order
    const firstEntry = apiKeys.entries().next().value;
    if (firstEntry) {
      const [provider, apiKey] = firstEntry;
      return { provider, apiKey };
    }
  }

  // Fallback to environment variables
  if (process.env.MISTRAL_API_KEY) {
    return {
      provider: 'mistral',
      apiKey: process.env.MISTRAL_API_KEY,
    };
  }

  if (process.env.OPENAI_API_KEY) {
    return {
      provider: 'openai',
      apiKey: process.env.OPENAI_API_KEY,
    };
  }

  if (process.env.ANTHROPIC_API_KEY) {
    return {
      provider: 'anthropic',
      apiKey: process.env.ANTHROPIC_API_KEY,
    };
  }

  if (process.env.GOOGLE_API_KEY) {
    return {
      provider: 'google',
      apiKey: process.env.GOOGLE_API_KEY,
    };
  }

  return null;
}

/**
 * Get provider for a specific provider name (used when user selects model in UI)
 */
export async function getProviderByName(
  userId: string,
  provider: AIProvider,
  model?: string
): Promise<ProviderConfig | null> {
  const apiKeys = await getUserApiKeys(userId);

  if (apiKeys.has(provider)) {
    return {
      provider,
      apiKey: apiKeys.get(provider)!,
      model,
    };
  }

  // Check environment variable fallback
  const envKeyMap: Record<AIProvider, string | undefined> = {
    mistral: process.env.MISTRAL_API_KEY,
    openai: process.env.OPENAI_API_KEY,
    anthropic: process.env.ANTHROPIC_API_KEY,
    google: process.env.GOOGLE_API_KEY,
  };

  if (envKeyMap[provider]) {
    return {
      provider,
      apiKey: envKeyMap[provider]!,
      model,
    };
  }

  return null;
}

/**
 * Get all configured providers for a user (for UI dropdowns)
 */
export async function getConfiguredProviders(userId: string): Promise<AIProvider[]> {
  const apiKeys = await prisma.aPIKeyConfig.findMany({
    where: {
      psychiatristId: userId,
      isActive: true,
    },
    select: { provider: true },
  });

  return apiKeys.map(k => k.provider as AIProvider);
}

/**
 * Legacy function - gets first available provider
 * @deprecated Use getUserProviderForPurpose instead
 */
export async function getUserProvider(userId: string): Promise<ProviderConfig | null> {
  return getUserProviderForPurpose(userId, 'chat');
}

// ============================================================================
// Encryption Utilities (Simple for dev, use proper encryption in production)
// ============================================================================

export function encryptApiKey(key: string): string {
  // In production, use proper encryption (e.g., AES-256-GCM with a secret)
  return Buffer.from(key).toString('base64');
}

export function decryptApiKey(encryptedKey: string): string {
  return Buffer.from(encryptedKey, 'base64').toString('utf-8');
}

// ============================================================================
// Track Token Usage
// ============================================================================

export async function trackTokenUsage(
  userId: string,
  provider: string,
  model: string,
  inputTokens: number,
  outputTokens: number,
  operation: string
): Promise<void> {
  // Estimate cost (rough estimates, adjust based on actual pricing)
  const costs: Record<string, Record<string, { input: number; output: number }>> = {
    mistral: {
      'mistral-large-latest': { input: 0.002, output: 0.006 },
      'mistral-medium-latest': { input: 0.00275, output: 0.0081 },
      'mistral-small-latest': { input: 0.0002, output: 0.0006 },
      default: { input: 0.0002, output: 0.0006 },
    },
    openai: {
      'gpt-4o': { input: 0.005, output: 0.015 },
      'gpt-4o-mini': { input: 0.00015, output: 0.0006 },
      'gpt-4-turbo': { input: 0.01, output: 0.03 },
      default: { input: 0.0015, output: 0.002 },
    },
    anthropic: {
      'claude-3-5-sonnet-latest': { input: 0.003, output: 0.015 },
      'claude-3-5-haiku-latest': { input: 0.00025, output: 0.00125 },
      'claude-3-opus-latest': { input: 0.015, output: 0.075 },
      default: { input: 0.003, output: 0.015 },
    },
    google: {
      'gemini-1.5-pro': { input: 0.00125, output: 0.005 },
      'gemini-1.5-flash': { input: 0.000075, output: 0.0003 },
      default: { input: 0.000125, output: 0.000375 },
    },
  };

  const providerCosts = costs[provider] || costs.mistral;
  const modelCosts = providerCosts[model] || providerCosts.default;
  const cost = (inputTokens / 1000) * modelCosts.input + (outputTokens / 1000) * modelCosts.output;

  await prisma.tokenUsage.create({
    data: {
      psychiatristId: userId,
      provider,
      model,
      inputTokens,
      outputTokens,
      totalTokens: inputTokens + outputTokens,
      cost,
      operation,
    },
  });

  // Update last used timestamp on API key
  await prisma.aPIKeyConfig.updateMany({
    where: {
      psychiatristId: userId,
      provider,
      isActive: true,
    },
    data: {
      lastUsedAt: new Date(),
    },
  });
}
