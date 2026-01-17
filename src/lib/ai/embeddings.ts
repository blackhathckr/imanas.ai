/**
 * Embeddings Utility
 *
 * Generate text embeddings using multiple providers for RAG search.
 * Supports: Mistral (mistral-embed), OpenAI (text-embedding-3-small)
 * All providers output 1024 dimensions for compatibility.
 */

import { prisma } from '@/lib/db/prisma';

// ============================================================================
// Types
// ============================================================================

export type EmbeddingProvider = 'mistral' | 'openai';

export interface EmbeddingResult {
  embedding: number[];
  tokens: number;
  provider: EmbeddingProvider;
}

export interface EmbeddingConfig {
  provider: EmbeddingProvider;
  apiKey: string;
}

// ============================================================================
// Get User's Embedding Provider
// ============================================================================

export async function getUserEmbeddingConfig(userId: string): Promise<EmbeddingConfig | null> {
  // Check user preferences first
  const preferences = await prisma.userAIPreferences.findUnique({
    where: { psychiatristId: userId },
  });

  const preferredProvider = preferences?.embeddingProvider as EmbeddingProvider | null;

  // Get API keys
  const apiKeys = await prisma.aPIKeyConfig.findMany({
    where: {
      psychiatristId: userId,
      provider: { in: ['mistral', 'openai'] },
      isActive: true,
    },
  });

  // If user has a preferred provider with a key, use it
  if (preferredProvider) {
    const preferredKey = apiKeys.find(k => k.provider === preferredProvider);
    if (preferredKey) {
      return {
        provider: preferredProvider,
        apiKey: Buffer.from(preferredKey.encryptedKey, 'base64').toString('utf-8'),
      };
    }
  }

  // Otherwise use first available: prefer Mistral (free tier), then OpenAI
  const mistralKey = apiKeys.find(k => k.provider === 'mistral');
  if (mistralKey) {
    return {
      provider: 'mistral',
      apiKey: Buffer.from(mistralKey.encryptedKey, 'base64').toString('utf-8'),
    };
  }

  const openaiKey = apiKeys.find(k => k.provider === 'openai');
  if (openaiKey) {
    return {
      provider: 'openai',
      apiKey: Buffer.from(openaiKey.encryptedKey, 'base64').toString('utf-8'),
    };
  }

  // Fallback to env vars
  if (process.env.MISTRAL_API_KEY) {
    return { provider: 'mistral', apiKey: process.env.MISTRAL_API_KEY };
  }
  if (process.env.OPENAI_API_KEY) {
    return { provider: 'openai', apiKey: process.env.OPENAI_API_KEY };
  }

  return null;
}

// ============================================================================
// Generate Embedding (Single)
// ============================================================================

export async function generateEmbedding(
  text: string,
  config?: EmbeddingConfig
): Promise<EmbeddingResult | null> {
  if (!config) {
    console.warn('No embedding config provided');
    return null;
  }

  const { provider, apiKey } = config;

  try {
    if (provider === 'mistral') {
      return await generateMistralEmbedding(text, apiKey);
    } else if (provider === 'openai') {
      return await generateOpenAIEmbedding(text, apiKey);
    }
    return null;
  } catch (error) {
    console.error(`Error generating ${provider} embedding:`, error);
    return null;
  }
}

// ============================================================================
// Generate Batch Embeddings
// ============================================================================

export async function generateBatchEmbeddings(
  texts: string[],
  config?: EmbeddingConfig
): Promise<(EmbeddingResult | null)[]> {
  if (!config) {
    console.warn('No embedding config provided');
    return texts.map(() => null);
  }

  const { provider, apiKey } = config;

  try {
    if (provider === 'mistral') {
      return await generateMistralBatchEmbeddings(texts, apiKey);
    } else if (provider === 'openai') {
      return await generateOpenAIBatchEmbeddings(texts, apiKey);
    }
    return texts.map(() => null);
  } catch (error) {
    console.error(`Error generating ${provider} batch embeddings:`, error);
    return texts.map(() => null);
  }
}

// ============================================================================
// Mistral Embeddings
// ============================================================================

async function generateMistralEmbedding(
  text: string,
  apiKey: string
): Promise<EmbeddingResult | null> {
  const response = await fetch('https://api.mistral.ai/v1/embeddings', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${apiKey}`,
    },
    body: JSON.stringify({
      model: 'mistral-embed',
      input: [text.slice(0, 8000)],
    }),
  });

  if (!response.ok) {
    const error = await response.json().catch(() => ({}));
    throw new Error(error.message || `Mistral API error: ${response.status}`);
  }

  const data = await response.json();
  return {
    embedding: data.data[0].embedding,
    tokens: data.usage?.total_tokens || 0,
    provider: 'mistral',
  };
}

async function generateMistralBatchEmbeddings(
  texts: string[],
  apiKey: string
): Promise<(EmbeddingResult | null)[]> {
  const response = await fetch('https://api.mistral.ai/v1/embeddings', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${apiKey}`,
    },
    body: JSON.stringify({
      model: 'mistral-embed',
      input: texts.map(t => t.slice(0, 8000)),
    }),
  });

  if (!response.ok) {
    const error = await response.json().catch(() => ({}));
    throw new Error(error.message || `Mistral API error: ${response.status}`);
  }

  const data = await response.json();
  const tokensPerText = Math.ceil((data.usage?.total_tokens || 0) / texts.length);

  return data.data.map((item: { embedding: number[] }) => ({
    embedding: item.embedding,
    tokens: tokensPerText,
    provider: 'mistral' as const,
  }));
}

// ============================================================================
// OpenAI Embeddings
// ============================================================================

async function generateOpenAIEmbedding(
  text: string,
  apiKey: string
): Promise<EmbeddingResult | null> {
  const response = await fetch('https://api.openai.com/v1/embeddings', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${apiKey}`,
    },
    body: JSON.stringify({
      model: 'text-embedding-3-small',
      input: text.slice(0, 8000),
      dimensions: 1024, // Match Mistral's dimension
    }),
  });

  if (!response.ok) {
    const error = await response.json().catch(() => ({}));
    throw new Error(error.error?.message || `OpenAI API error: ${response.status}`);
  }

  const data = await response.json();
  return {
    embedding: data.data[0].embedding,
    tokens: data.usage?.total_tokens || 0,
    provider: 'openai',
  };
}

async function generateOpenAIBatchEmbeddings(
  texts: string[],
  apiKey: string
): Promise<(EmbeddingResult | null)[]> {
  const response = await fetch('https://api.openai.com/v1/embeddings', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${apiKey}`,
    },
    body: JSON.stringify({
      model: 'text-embedding-3-small',
      input: texts.map(t => t.slice(0, 8000)),
      dimensions: 1024, // Match Mistral's dimension
    }),
  });

  if (!response.ok) {
    const error = await response.json().catch(() => ({}));
    throw new Error(error.error?.message || `OpenAI API error: ${response.status}`);
  }

  const data = await response.json();
  const tokensPerText = Math.ceil((data.usage?.total_tokens || 0) / texts.length);

  return data.data.map((item: { embedding: number[] }) => ({
    embedding: item.embedding,
    tokens: tokensPerText,
    provider: 'openai' as const,
  }));
}

// ============================================================================
// Text Preprocessing
// ============================================================================

export function prepareTextForEmbedding(
  content: string,
  metadata?: {
    type?: string;
    patientName?: string;
    date?: Date;
  }
): string {
  let text = content.trim();

  // Add metadata context
  if (metadata) {
    const parts = [];

    if (metadata.type) {
      parts.push(`[${metadata.type}]`);
    }

    if (metadata.patientName) {
      parts.push(`Patient: ${metadata.patientName}`);
    }

    if (metadata.date) {
      parts.push(`Date: ${metadata.date.toISOString().split('T')[0]}`);
    }

    if (parts.length > 0) {
      text = `${parts.join(' | ')}\n\n${text}`;
    }
  }

  // Clean up whitespace
  text = text.replace(/\s+/g, ' ').trim();

  return text;
}

// ============================================================================
// Similarity Search Helper
// ============================================================================

export function cosineSimilarity(a: number[], b: number[]): number {
  if (a.length !== b.length) {
    throw new Error('Vectors must have the same length');
  }

  let dotProduct = 0;
  let normA = 0;
  let normB = 0;

  for (let i = 0; i < a.length; i++) {
    dotProduct += a[i] * b[i];
    normA += a[i] * a[i];
    normB += b[i] * b[i];
  }

  return dotProduct / (Math.sqrt(normA) * Math.sqrt(normB));
}
