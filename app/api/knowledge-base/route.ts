/**
 * Knowledge Base API
 *
 * POST /api/knowledge-base - Create a new document (file upload, text, or URL)
 * GET /api/knowledge-base - List documents
 */

import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@/lib/auth/auth-options';
import {
  ingestFile,
  ingestText,
  ingestUrl,
  listDocuments,
  getDocumentCategories,
} from '@/lib/ai/document-processor';
import { z } from 'zod';

// ============================================================================
// Schemas
// ============================================================================

const textInputSchema = z.object({
  type: z.literal('text'),
  title: z.string().min(1).max(200),
  content: z.string().min(1).max(100000),
  description: z.string().max(1000).optional(),
  category: z.string().max(100).optional(),
  tags: z.array(z.string().max(50)).max(10).optional(),
});

const urlInputSchema = z.object({
  type: z.literal('url'),
  url: z.string().url(),
  title: z.string().min(1).max(200).optional(),
  description: z.string().max(1000).optional(),
  category: z.string().max(100).optional(),
  tags: z.array(z.string().max(50)).max(10).optional(),
});

// ============================================================================
// POST /api/knowledge-base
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

    const contentType = request.headers.get('content-type') || '';

    // Handle file uploads (multipart/form-data)
    if (contentType.includes('multipart/form-data')) {
      const formData = await request.formData();
      const file = formData.get('file') as File | null;
      const title = formData.get('title') as string;
      const description = formData.get('description') as string | null;
      const category = formData.get('category') as string | null;
      const tagsStr = formData.get('tags') as string | null;

      if (!file) {
        return NextResponse.json({ error: 'No file provided' }, { status: 400 });
      }

      if (!title) {
        return NextResponse.json({ error: 'Title is required' }, { status: 400 });
      }

      // Validate file size (max 10MB)
      if (file.size > 10 * 1024 * 1024) {
        return NextResponse.json(
          { error: 'File too large. Maximum size is 10MB.' },
          { status: 400 }
        );
      }

      // Validate file type
      const allowedTypes = [
        'application/pdf',
        'text/plain',
        'text/markdown',
        'text/html',
        'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
      ];

      if (!allowedTypes.includes(file.type) && !file.name.endsWith('.md')) {
        return NextResponse.json(
          { error: 'Unsupported file type. Allowed: PDF, TXT, MD, HTML, DOCX' },
          { status: 400 }
        );
      }

      const tags = tagsStr ? tagsStr.split(',').map((t) => t.trim()) : undefined;

      const result = await ingestFile(session.user.id, {
        file,
        fileName: file.name,
        mimeType: file.type || 'text/plain',
        title,
        description: description || undefined,
        category: category || undefined,
        tags,
      });

      return NextResponse.json(result, { status: 201 });
    }

    // Handle JSON input (text or URL)
    const body = await request.json();

    if (body.type === 'text') {
      const validated = textInputSchema.parse(body);
      const result = await ingestText(session.user.id, {
        title: validated.title,
        content: validated.content,
        description: validated.description,
        category: validated.category,
        tags: validated.tags,
      });
      return NextResponse.json(result, { status: 201 });
    }

    if (body.type === 'url') {
      const validated = urlInputSchema.parse(body);
      const result = await ingestUrl(session.user.id, {
        url: validated.url,
        title: validated.title || new URL(validated.url).hostname,
        description: validated.description,
        category: validated.category,
        tags: validated.tags,
      });
      return NextResponse.json(result, { status: 201 });
    }

    return NextResponse.json(
      { error: 'Invalid input type. Use "text", "url", or upload a file.' },
      { status: 400 }
    );
  } catch (error) {
    console.error('Knowledge base create error:', error);

    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { error: 'Validation failed', details: error.issues },
        { status: 400 }
      );
    }

    return NextResponse.json(
      { error: 'Failed to create document' },
      { status: 500 }
    );
  }
}

// ============================================================================
// GET /api/knowledge-base
// ============================================================================

export async function GET(request: NextRequest) {
  try {
    const session = await auth();

    if (!session?.user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    if (session.user.role !== 'PSYCHIATRIST') {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }

    const { searchParams } = new URL(request.url);
    const category = searchParams.get('category') || undefined;
    const status = searchParams.get('status') || undefined;
    const search = searchParams.get('search') || undefined;
    const limit = parseInt(searchParams.get('limit') || '20', 10);
    const offset = parseInt(searchParams.get('offset') || '0', 10);
    const categoriesOnly = searchParams.get('categories') === 'true';

    // Return only categories if requested
    if (categoriesOnly) {
      const categories = await getDocumentCategories(session.user.id);
      return NextResponse.json({ categories });
    }

    const result = await listDocuments(session.user.id, {
      category,
      status,
      search,
      limit: Math.min(limit, 100),
      offset,
    });

    return NextResponse.json(result);
  } catch (error) {
    console.error('Knowledge base list error:', error);
    return NextResponse.json(
      { error: 'Failed to list documents' },
      { status: 500 }
    );
  }
}
