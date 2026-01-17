/**
 * API Key Test Endpoint
 *
 * POST /api/settings/api-keys/test - Test an API key
 */

import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@/lib/auth/auth-options';

// ============================================================================
// POST - Test API Key
// ============================================================================

export async function POST(request: NextRequest) {
  try {
    const session = await auth();

    if (!session?.user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { provider, apiKey } = await request.json();

    if (!provider || !apiKey) {
      return NextResponse.json({ error: 'Provider and API key are required' }, { status: 400 });
    }

    let isValid = false;
    let error = '';

    switch (provider) {
      case 'mistral':
        ({ isValid, error } = await testMistralKey(apiKey));
        break;
      case 'openai':
        ({ isValid, error } = await testOpenAIKey(apiKey));
        break;
      case 'anthropic':
        ({ isValid, error } = await testAnthropicKey(apiKey));
        break;
      case 'google':
        ({ isValid, error } = await testGoogleKey(apiKey));
        break;
      default:
        return NextResponse.json({ error: 'Unsupported provider' }, { status: 400 });
    }

    if (isValid) {
      return NextResponse.json({ success: true });
    } else {
      return NextResponse.json({ error: error || 'Invalid API key' }, { status: 400 });
    }
  } catch (error) {
    console.error('Error testing API key:', error);
    return NextResponse.json({ error: 'Failed to test API key' }, { status: 500 });
  }
}

// ============================================================================
// Provider Test Functions
// ============================================================================

async function testMistralKey(key: string): Promise<{ isValid: boolean; error: string }> {
  try {
    const response = await fetch('https://api.mistral.ai/v1/models', {
      headers: { Authorization: `Bearer ${key}` },
    });

    if (response.ok) {
      return { isValid: true, error: '' };
    }

    const data = await response.json().catch(() => ({}));
    return { isValid: false, error: data.message || 'Invalid Mistral API key' };
  } catch (err) {
    return { isValid: false, error: 'Failed to connect to Mistral API' };
  }
}

async function testOpenAIKey(key: string): Promise<{ isValid: boolean; error: string }> {
  try {
    const response = await fetch('https://api.openai.com/v1/models', {
      headers: { Authorization: `Bearer ${key}` },
    });

    if (response.ok) {
      return { isValid: true, error: '' };
    }

    const data = await response.json().catch(() => ({}));
    return { isValid: false, error: data.error?.message || 'Invalid OpenAI API key' };
  } catch (err) {
    return { isValid: false, error: 'Failed to connect to OpenAI API' };
  }
}

async function testAnthropicKey(key: string): Promise<{ isValid: boolean; error: string }> {
  try {
    // Anthropic doesn't have a simple models endpoint, so we make a minimal request
    const response = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-api-key': key,
        'anthropic-version': '2023-06-01',
      },
      body: JSON.stringify({
        model: 'claude-3-haiku-20240307',
        max_tokens: 1,
        messages: [{ role: 'user', content: 'Hi' }],
      }),
    });

    // 200 = valid, 400 = valid key but bad request, 401/403 = invalid key
    if (response.ok || response.status === 400) {
      return { isValid: true, error: '' };
    }

    const data = await response.json().catch(() => ({}));
    return { isValid: false, error: data.error?.message || 'Invalid Anthropic API key' };
  } catch (err) {
    return { isValid: false, error: 'Failed to connect to Anthropic API' };
  }
}

async function testGoogleKey(key: string): Promise<{ isValid: boolean; error: string }> {
  try {
    const response = await fetch(
      `https://generativelanguage.googleapis.com/v1/models?key=${key}`
    );

    if (response.ok) {
      return { isValid: true, error: '' };
    }

    const data = await response.json().catch(() => ({}));
    return { isValid: false, error: data.error?.message || 'Invalid Google API key' };
  } catch (err) {
    return { isValid: false, error: 'Failed to connect to Google API' };
  }
}
