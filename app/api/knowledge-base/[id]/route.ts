/**
 * Knowledge Base Document API
 *
 * GET /api/knowledge-base/[id] - Get document details
 * PATCH /api/knowledge-base/[id] - Update document metadata
 * DELETE /api/knowledge-base/[id] - Delete document
 */

import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@/lib/auth/auth-options';
import {
  getDocument,
  updateDocument,
  deleteDocument,
  reprocessDocument,
} from '@/lib/ai/document-processor';
import { z } from 'zod';

interface RouteParams {
  params: Promise<{ id: string }>;
}

// ============================================================================
// Schemas
// ============================================================================

const updateSchema = z.object({
  title: z.string().min(1).max(200).optional(),
  description: z.string().max(1000).optional().nullable(),
  category: z.string().max(100).optional().nullable(),
  tags: z.array(z.string().max(50)).max(10).optional(),
});

// ============================================================================
// GET /api/knowledge-base/[id]
// ============================================================================

export async function GET(request: NextRequest, { params }: RouteParams) {
  try {
    const session = await auth();
    const { id } = await params;

    if (!session?.user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    if (session.user.role !== 'PSYCHIATRIST') {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }

    const document = await getDocument(session.user.id, id);

    if (!document) {
      return NextResponse.json({ error: 'Document not found' }, { status: 404 });
    }

    return NextResponse.json(document);
  } catch (error) {
    console.error('Get document error:', error);
    return NextResponse.json(
      { error: 'Failed to get document' },
      { status: 500 }
    );
  }
}

// ============================================================================
// PATCH /api/knowledge-base/[id]
// ============================================================================

export async function PATCH(request: NextRequest, { params }: RouteParams) {
  try {
    const session = await auth();
    const { id } = await params;

    if (!session?.user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    if (session.user.role !== 'PSYCHIATRIST') {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }

    const body = await request.json();

    // Check for reprocess action
    if (body.action === 'reprocess') {
      const success = await reprocessDocument(session.user.id, id);
      if (!success) {
        return NextResponse.json({ error: 'Document not found' }, { status: 404 });
      }
      return NextResponse.json({ success: true, message: 'Document queued for reprocessing' });
    }

    const validated = updateSchema.parse(body);

    const result = await updateDocument(session.user.id, id, {
      title: validated.title,
      description: validated.description ?? undefined,
      category: validated.category ?? undefined,
      tags: validated.tags,
    });

    if (result.count === 0) {
      return NextResponse.json({ error: 'Document not found' }, { status: 404 });
    }

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Update document error:', error);

    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { error: 'Validation failed', details: error.issues },
        { status: 400 }
      );
    }

    return NextResponse.json(
      { error: 'Failed to update document' },
      { status: 500 }
    );
  }
}

// ============================================================================
// DELETE /api/knowledge-base/[id]
// ============================================================================

export async function DELETE(request: NextRequest, { params }: RouteParams) {
  try {
    const session = await auth();
    const { id } = await params;

    if (!session?.user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    if (session.user.role !== 'PSYCHIATRIST') {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }

    const success = await deleteDocument(session.user.id, id);

    if (!success) {
      return NextResponse.json({ error: 'Document not found' }, { status: 404 });
    }

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Delete document error:', error);
    return NextResponse.json(
      { error: 'Failed to delete document' },
      { status: 500 }
    );
  }
}
