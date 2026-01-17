/**
 * Enhanced Embedding Service
 *
 * Handles embedding generation, storage, and batch processing for RAG.
 * Supports auto-generation on content creation and background job processing.
 */

import { prisma } from '@/lib/db/prisma';
import {
  generateEmbedding,
  generateBatchEmbeddings,
  prepareTextForEmbedding,
  getUserEmbeddingConfig,
  EmbeddingConfig,
} from './embeddings';

// ============================================================================
// Types
// ============================================================================

export interface EmbeddingJobResult {
  success: boolean;
  entityType: string;
  entityId: string;
  error?: string;
  tokens?: number;
}

export interface ChunkOptions {
  maxTokens?: number;       // Max tokens per chunk (default: 500)
  overlap?: number;         // Token overlap between chunks (default: 50)
  separator?: string;       // Primary split separator
}

// ============================================================================
// Text Chunking
// ============================================================================

/**
 * Split text into chunks for embedding
 * Uses sentence boundaries for cleaner splits
 */
export function chunkText(
  text: string,
  options: ChunkOptions = {}
): Array<{ content: string; startOffset: number; endOffset: number }> {
  const { maxTokens = 500, overlap = 50 } = options;

  // Rough token estimation: ~4 chars per token for English
  const maxChars = maxTokens * 4;
  const overlapChars = overlap * 4;

  const chunks: Array<{ content: string; startOffset: number; endOffset: number }> = [];

  if (text.length <= maxChars) {
    return [{ content: text, startOffset: 0, endOffset: text.length }];
  }

  // Split by paragraphs first, then sentences
  const paragraphs = text.split(/\n\n+/);
  let currentChunk = '';
  let currentStart = 0;
  let offset = 0;

  for (const paragraph of paragraphs) {
    const paragraphWithBreak = paragraph + '\n\n';

    if (currentChunk.length + paragraphWithBreak.length > maxChars) {
      // Save current chunk if it has content
      if (currentChunk.trim()) {
        chunks.push({
          content: currentChunk.trim(),
          startOffset: currentStart,
          endOffset: offset,
        });
      }

      // Start new chunk with overlap from end of previous
      if (overlapChars > 0 && currentChunk.length > overlapChars) {
        currentChunk = currentChunk.slice(-overlapChars) + paragraphWithBreak;
        currentStart = offset - overlapChars;
      } else {
        currentChunk = paragraphWithBreak;
        currentStart = offset;
      }
    } else {
      if (!currentChunk) {
        currentStart = offset;
      }
      currentChunk += paragraphWithBreak;
    }

    offset += paragraphWithBreak.length;
  }

  // Don't forget the last chunk
  if (currentChunk.trim()) {
    chunks.push({
      content: currentChunk.trim(),
      startOffset: currentStart,
      endOffset: offset,
    });
  }

  return chunks;
}

/**
 * Estimate token count for text (rough approximation)
 */
export function estimateTokens(text: string): number {
  return Math.ceil(text.length / 4);
}

// ============================================================================
// Summary Embedding
// ============================================================================

/**
 * Generate and store embedding for a consultation summary
 */
export async function embedSummary(
  summaryId: string,
  embeddingConfig?: EmbeddingConfig
): Promise<EmbeddingJobResult> {
  try {
    const summary = await prisma.consultationSummary.findUnique({
      where: { id: summaryId },
      include: {
        consultation: {
          include: {
            patient: {
              select: { firstName: true, lastName: true },
            },
            psychiatrist: {
              select: { id: true },
            },
          },
        },
      },
    });

    if (!summary) {
      return { success: false, entityType: 'summary', entityId: summaryId, error: 'Summary not found' };
    }

    // Get embedding config if not provided
    const config = embeddingConfig || await getUserEmbeddingConfig(summary.consultation.psychiatristId);
    if (!config) {
      return { success: false, entityType: 'summary', entityId: summaryId, error: 'No embedding provider configured' };
    }

    // Build text to embed - use all summary fields
    const textParts = [
      summary.chiefComplaint ? `Chief Complaint: ${summary.chiefComplaint}` : null,
      summary.summary ? `Summary: ${summary.summary}` : null,
      summary.diagnosis ? `Diagnosis: ${summary.diagnosis}` : null,
      summary.treatment ? `Treatment: ${summary.treatment}` : null,
      summary.medications ? `Medications: ${summary.medications}` : null,
      summary.followUpNotes ? `Follow-up: ${summary.followUpNotes}` : null,
      summary.nextSteps ? `Next Steps: ${summary.nextSteps}` : null,
    ].filter(Boolean);

    const patientName = summary.consultation.patient
      ? `${summary.consultation.patient.firstName} ${summary.consultation.patient.lastName}`
      : undefined;

    const textToEmbed = prepareTextForEmbedding(textParts.join('\n\n'), {
      type: 'Consultation Summary',
      patientName,
      date: summary.createdAt,
    });

    const result = await generateEmbedding(textToEmbed, config);

    if (!result) {
      return { success: false, entityType: 'summary', entityId: summaryId, error: 'Embedding generation failed' };
    }

    // Store embedding using raw SQL (pgvector)
    const embeddingStr = `[${result.embedding.join(',')}]`;
    await prisma.$executeRawUnsafe(`
      UPDATE consultation_summaries
      SET embedding = '${embeddingStr}'::vector
      WHERE id = '${summaryId}'
    `);

    return { success: true, entityType: 'summary', entityId: summaryId, tokens: result.tokens };
  } catch (error) {
    console.error('Error embedding summary:', error);
    return {
      success: false,
      entityType: 'summary',
      entityId: summaryId,
      error: error instanceof Error ? error.message : 'Unknown error',
    };
  }
}

// ============================================================================
// Document Embedding
// ============================================================================

/**
 * Process and embed a knowledge document
 */
export async function embedDocument(
  documentId: string,
  embeddingConfig?: EmbeddingConfig
): Promise<EmbeddingJobResult> {
  try {
    // Update status to processing
    await prisma.knowledgeDocument.update({
      where: { id: documentId },
      data: { status: 'PROCESSING' },
    });

    const document = await prisma.knowledgeDocument.findUnique({
      where: { id: documentId },
    });

    if (!document || !document.content) {
      await prisma.knowledgeDocument.update({
        where: { id: documentId },
        data: { status: 'FAILED', errorMessage: 'No content to embed' },
      });
      return { success: false, entityType: 'document', entityId: documentId, error: 'No content' };
    }

    // Get embedding config if not provided
    const config = embeddingConfig || await getUserEmbeddingConfig(document.psychiatristId);

    // Chunk the document
    const chunks = chunkText(document.content);

    // Delete existing chunks
    await prisma.documentChunk.deleteMany({
      where: { documentId },
    });

    // Create chunks without embeddings first
    const createdChunks = await Promise.all(
      chunks.map((chunk, index) =>
        prisma.documentChunk.create({
          data: {
            documentId,
            content: chunk.content,
            chunkIndex: index,
            startOffset: chunk.startOffset,
            endOffset: chunk.endOffset,
            tokenCount: estimateTokens(chunk.content),
          },
        })
      )
    );

    // Generate embeddings in batches (only if config available)
    const batchSize = 20;
    let totalTokens = 0;
    let embeddingsGenerated = false;

    if (config) {
      console.log(`[Document] Generating embeddings using ${config.provider} for ${documentId}`);
      for (let i = 0; i < createdChunks.length; i += batchSize) {
        const batch = createdChunks.slice(i, i + batchSize);
        const texts = batch.map((c) =>
          prepareTextForEmbedding(c.content, {
            type: document.category || 'Knowledge Base',
          })
        );

        const embeddings = await generateBatchEmbeddings(texts, config);

        // Store embeddings
        for (let j = 0; j < batch.length; j++) {
          const embedding = embeddings[j];
          if (embedding) {
            embeddingsGenerated = true;
            const embeddingStr = `[${embedding.embedding.join(',')}]`;
            await prisma.$executeRawUnsafe(`
              UPDATE document_chunks
              SET embedding = '${embeddingStr}'::vector
              WHERE id = '${batch[j].id}'
            `);
            totalTokens += embedding.tokens;
          }
        }
      }
    } else {
      console.warn(`[Document] No embedding provider configured - skipping embeddings for ${documentId}`);
    }

    // Update document status
    await prisma.knowledgeDocument.update({
      where: { id: documentId },
      data: {
        status: 'COMPLETED',
        totalChunks: createdChunks.length,
        processedAt: new Date(),
        errorMessage: !embeddingsGenerated && !config ? 'Embeddings skipped - no Mistral or OpenAI API key' : null,
      },
    });

    return { success: true, entityType: 'document', entityId: documentId, tokens: totalTokens };
  } catch (error) {
    console.error('Error embedding document:', error);

    await prisma.knowledgeDocument.update({
      where: { id: documentId },
      data: {
        status: 'FAILED',
        errorMessage: error instanceof Error ? error.message : 'Unknown error',
      },
    });

    return {
      success: false,
      entityType: 'document',
      entityId: documentId,
      error: error instanceof Error ? error.message : 'Unknown error',
    };
  }
}

// ============================================================================
// Job Queue Processing
// ============================================================================

/**
 * Queue an embedding job for async processing
 */
export async function queueEmbeddingJob(
  psychiatristId: string,
  entityType: 'document' | 'summary' | 'transcript',
  entityId: string,
  priority: number = 0
): Promise<string> {
  const job = await prisma.embeddingJob.create({
    data: {
      psychiatristId,
      entityType,
      entityId,
      priority,
    },
  });
  return job.id;
}

/**
 * Process pending embedding jobs
 * Call this from a cron job or background worker
 */
export async function processEmbeddingJobs(
  limit: number = 10,
  embeddingConfig?: EmbeddingConfig
): Promise<EmbeddingJobResult[]> {
  const results: EmbeddingJobResult[] = [];

  // Get pending jobs ordered by priority and age
  const jobs = await prisma.embeddingJob.findMany({
    where: {
      status: 'pending',
      scheduledFor: { lte: new Date() },
      attempts: { lt: prisma.embeddingJob.fields.maxAttempts },
    },
    orderBy: [{ priority: 'desc' }, { createdAt: 'asc' }],
    take: limit,
  });

  for (const job of jobs) {
    // Mark as processing
    await prisma.embeddingJob.update({
      where: { id: job.id },
      data: {
        status: 'processing',
        startedAt: new Date(),
        attempts: { increment: 1 },
      },
    });

    let result: EmbeddingJobResult;

    try {
      if (job.entityType === 'document') {
        result = await embedDocument(job.entityId, embeddingConfig);
      } else if (job.entityType === 'summary') {
        result = await embedSummary(job.entityId, embeddingConfig);
      } else {
        result = { success: false, entityType: job.entityType, entityId: job.entityId, error: 'Unknown entity type' };
      }

      // Update job status
      await prisma.embeddingJob.update({
        where: { id: job.id },
        data: {
          status: result.success ? 'completed' : 'failed',
          completedAt: new Date(),
          errorMessage: result.error,
        },
      });

      results.push(result);
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Unknown error';

      await prisma.embeddingJob.update({
        where: { id: job.id },
        data: {
          status: job.attempts + 1 >= job.maxAttempts ? 'failed' : 'pending',
          errorMessage,
          scheduledFor: new Date(Date.now() + 60000 * Math.pow(2, job.attempts)), // Exponential backoff
        },
      });

      results.push({
        success: false,
        entityType: job.entityType,
        entityId: job.entityId,
        error: errorMessage,
      });
    }
  }

  return results;
}

// ============================================================================
// Batch Embedding for Existing Data
// ============================================================================

/**
 * Queue all un-embedded summaries for processing
 */
export async function queueAllUnembeddedSummaries(psychiatristId?: string): Promise<number> {
  const whereClause: Record<string, unknown> = {};

  if (psychiatristId) {
    whereClause.consultation = { psychiatristId };
  }

  // Find summaries without embeddings using raw query
  const unembeddedSummaries = await prisma.$queryRaw<Array<{ id: string; psychiatrist_id: string }>>`
    SELECT cs.id, c."psychiatristId" as psychiatrist_id
    FROM consultation_summaries cs
    JOIN consultations c ON cs."consultationId" = c.id
    WHERE cs.embedding IS NULL
    ${psychiatristId ? prisma.$queryRaw`AND c."psychiatristId" = ${psychiatristId}` : prisma.$queryRaw``}
  `;

  let queued = 0;
  for (const summary of unembeddedSummaries) {
    // Check if job already exists
    const existingJob = await prisma.embeddingJob.findFirst({
      where: {
        entityType: 'summary',
        entityId: summary.id,
        status: { in: ['pending', 'processing'] },
      },
    });

    if (!existingJob) {
      await queueEmbeddingJob(summary.psychiatrist_id, 'summary', summary.id);
      queued++;
    }
  }

  return queued;
}

/**
 * Queue all un-embedded documents for processing
 */
export async function queueAllUnembeddedDocuments(psychiatristId?: string): Promise<number> {
  const documents = await prisma.knowledgeDocument.findMany({
    where: {
      status: 'PENDING',
      content: { not: null },
      ...(psychiatristId && { psychiatristId }),
    },
  });

  let queued = 0;
  for (const doc of documents) {
    const existingJob = await prisma.embeddingJob.findFirst({
      where: {
        entityType: 'document',
        entityId: doc.id,
        status: { in: ['pending', 'processing'] },
      },
    });

    if (!existingJob) {
      await queueEmbeddingJob(doc.psychiatristId, 'document', doc.id);
      queued++;
    }
  }

  return queued;
}

// ============================================================================
// Stats and Monitoring
// ============================================================================

export interface EmbeddingStats {
  totalSummaries: number;
  embeddedSummaries: number;
  totalDocuments: number;
  processedDocuments: number;
  totalChunks: number;
  pendingJobs: number;
  failedJobs: number;
}

export async function getEmbeddingStats(psychiatristId: string): Promise<EmbeddingStats> {
  const [
    totalSummaries,
    embeddedSummaries,
    totalDocuments,
    processedDocuments,
    totalChunks,
    pendingJobs,
    failedJobs,
  ] = await Promise.all([
    // Total summaries
    prisma.consultationSummary.count({
      where: { consultation: { psychiatristId } },
    }),
    // Embedded summaries (raw query for vector check)
    prisma.$queryRaw<[{ count: bigint }]>`
      SELECT COUNT(*) as count
      FROM consultation_summaries cs
      JOIN consultations c ON cs."consultationId" = c.id
      WHERE c."psychiatristId" = ${psychiatristId}
      AND cs.embedding IS NOT NULL
    `.then((r) => Number(r[0].count)),
    // Total documents
    prisma.knowledgeDocument.count({
      where: { psychiatristId },
    }),
    // Processed documents
    prisma.knowledgeDocument.count({
      where: { psychiatristId, status: 'COMPLETED' },
    }),
    // Total chunks
    prisma.documentChunk.count({
      where: { document: { psychiatristId } },
    }),
    // Pending jobs
    prisma.embeddingJob.count({
      where: { psychiatristId, status: 'pending' },
    }),
    // Failed jobs
    prisma.embeddingJob.count({
      where: { psychiatristId, status: 'failed' },
    }),
  ]);

  return {
    totalSummaries,
    embeddedSummaries,
    totalDocuments,
    processedDocuments,
    totalChunks,
    pendingJobs,
    failedJobs,
  };
}
