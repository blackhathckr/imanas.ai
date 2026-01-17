/**
 * API Keys Management Endpoints
 *
 * GET    - List all API keys
 * POST   - Add new API key
 * PATCH  - Update API key (set active)
 * DELETE - Remove API key
 */

import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/db/prisma';
import { auth } from '@/lib/auth/auth-options';
import { encryptApiKey } from '@/lib/ai/providers';

// ============================================================================
// GET - List API Keys
// ============================================================================

export async function GET() {
  try {
    const session = await auth();

    if (!session?.user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const keys = await prisma.aPIKeyConfig.findMany({
      where: { psychiatristId: session.user.id },
      select: {
        id: true,
        provider: true,
        model: true,
        isActive: true,
        lastUsedAt: true,
        lastTestedAt: true,
        createdAt: true,
      },
      orderBy: [{ isActive: 'desc' }, { lastUsedAt: 'desc' }],
    });

    return NextResponse.json({ keys });
  } catch (error) {
    console.error('Error fetching API keys:', error);
    return NextResponse.json({ error: 'Failed to fetch API keys' }, { status: 500 });
  }
}

// ============================================================================
// POST - Add API Key
// ============================================================================

export async function POST(request: NextRequest) {
  try {
    const session = await auth();

    if (!session?.user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { provider, apiKey, model } = await request.json();

    if (!provider || !apiKey) {
      return NextResponse.json({ error: 'Provider and API key are required' }, { status: 400 });
    }

    // Encrypt the API key
    const encryptedKey = encryptApiKey(apiKey);

    // Check if key already exists for this provider
    const existing = await prisma.aPIKeyConfig.findFirst({
      where: {
        psychiatristId: session.user.id,
        provider,
      },
    });

    if (existing) {
      // Update existing key
      await prisma.aPIKeyConfig.update({
        where: { id: existing.id },
        data: {
          encryptedKey,
          model,
          isActive: true,
          updatedAt: new Date(),
        },
      });
    } else {
      // Deactivate other keys if this is the first one
      const hasActiveKey = await prisma.aPIKeyConfig.findFirst({
        where: {
          psychiatristId: session.user.id,
          isActive: true,
        },
      });

      // Create new key
      await prisma.aPIKeyConfig.create({
        data: {
          psychiatristId: session.user.id,
          provider,
          encryptedKey,
          model,
          isActive: !hasActiveKey,
        },
      });
    }

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Error saving API key:', error);
    return NextResponse.json({ error: 'Failed to save API key' }, { status: 500 });
  }
}

// ============================================================================
// PATCH - Update API Key (set active)
// ============================================================================

export async function PATCH(request: NextRequest) {
  try {
    const session = await auth();

    if (!session?.user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { id, isActive } = await request.json();

    if (!id) {
      return NextResponse.json({ error: 'Key ID is required' }, { status: 400 });
    }

    // If setting as active, deactivate others first
    if (isActive) {
      await prisma.aPIKeyConfig.updateMany({
        where: {
          psychiatristId: session.user.id,
          isActive: true,
        },
        data: { isActive: false },
      });
    }

    // Update the specified key
    await prisma.aPIKeyConfig.update({
      where: {
        id,
        psychiatristId: session.user.id,
      },
      data: { isActive },
    });

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Error updating API key:', error);
    return NextResponse.json({ error: 'Failed to update API key' }, { status: 500 });
  }
}

// ============================================================================
// DELETE - Remove API Key
// ============================================================================

export async function DELETE(request: NextRequest) {
  try {
    const session = await auth();

    if (!session?.user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const id = request.nextUrl.searchParams.get('id');

    if (!id) {
      return NextResponse.json({ error: 'Key ID is required' }, { status: 400 });
    }

    await prisma.aPIKeyConfig.delete({
      where: {
        id,
        psychiatristId: session.user.id,
      },
    });

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Error deleting API key:', error);
    return NextResponse.json({ error: 'Failed to delete API key' }, { status: 500 });
  }
}
