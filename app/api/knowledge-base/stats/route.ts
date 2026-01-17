/**
 * Knowledge Base Stats API
 *
 * GET /api/knowledge-base/stats - Get embedding statistics
 */

import { NextResponse } from 'next/server';
import { auth } from '@/lib/auth/auth-options';
import { getEmbeddingStats } from '@/lib/ai/embedding-service';

export async function GET() {
  try {
    const session = await auth();

    if (!session?.user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    if (session.user.role !== 'PSYCHIATRIST') {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }

    const stats = await getEmbeddingStats(session.user.id);

    return NextResponse.json(stats);
  } catch (error) {
    console.error('Stats error:', error);
    return NextResponse.json(
      { error: 'Failed to get stats' },
      { status: 500 }
    );
  }
}
