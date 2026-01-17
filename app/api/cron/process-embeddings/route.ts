/**
 * Cron Job: Process Embedding Jobs
 *
 * POST /api/cron/process-embeddings - Process pending embedding jobs
 *
 * This endpoint should be called periodically (e.g., every minute) by a cron service
 * like Vercel Cron, Railway, or a simple external cron trigger.
 *
 * For Vercel, add to vercel.json:
 * {
 *   "crons": [{
 *     "path": "/api/cron/process-embeddings",
 *     "schedule": "* * * * *"
 *   }]
 * }
 */

import { NextRequest, NextResponse } from 'next/server';
import { processEmbeddingJobs } from '@/lib/ai/embedding-service';
import { prisma } from '@/lib/db/prisma';

// Secret to authenticate cron requests
const CRON_SECRET = process.env.CRON_SECRET;

export async function POST(request: NextRequest) {
  try {
    // Verify cron secret if configured
    if (CRON_SECRET) {
      const authHeader = request.headers.get('authorization');
      if (authHeader !== `Bearer ${CRON_SECRET}`) {
        return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
      }
    }

    // Get API key from environment or first available user key
    let apiKey = process.env.OPENAI_API_KEY;

    if (!apiKey) {
      // Try to find any active OpenAI key
      const keyConfig = await prisma.aPIKeyConfig.findFirst({
        where: { provider: 'openai', isActive: true },
      });

      if (keyConfig) {
        apiKey = Buffer.from(keyConfig.encryptedKey, 'base64').toString('utf-8');
      }
    }

    if (!apiKey) {
      return NextResponse.json(
        { error: 'No OpenAI API key available' },
        { status: 500 }
      );
    }

    // Process up to 20 jobs per run
    const results = await processEmbeddingJobs(20, apiKey);

    // Count pending jobs
    const pendingCount = await prisma.embeddingJob.count({
      where: { status: 'pending' },
    });

    return NextResponse.json({
      success: true,
      processed: results.length,
      succeeded: results.filter((r) => r.success).length,
      failed: results.filter((r) => !r.success).length,
      pendingRemaining: pendingCount,
    });
  } catch (error) {
    console.error('Cron job error:', error);
    return NextResponse.json(
      { error: 'Failed to process embedding jobs' },
      { status: 500 }
    );
  }
}

// Also support GET for simple cron services
export async function GET(request: NextRequest) {
  return POST(request);
}
