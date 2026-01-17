/**
 * RAG Search Utility
 *
 * Semantic search across consultation summaries and knowledge base using pgvector.
 * Falls back to keyword search when embeddings unavailable.
 */

import { prisma } from '@/lib/db/prisma';
import { generateEmbedding, getUserEmbeddingConfig } from './embeddings';

// ============================================================================
// Types
// ============================================================================

export interface SearchResult {
  id: string;
  type: 'consultation' | 'patient' | 'transcript' | 'knowledge';
  content: string;
  score: number;
  metadata: {
    patientId?: string;
    patientName?: string;
    consultationId?: string;
    consultationDate?: Date;
    diagnosis?: string;
    documentId?: string;
    documentTitle?: string;
    category?: string;
    chunkIndex?: number;
  };
}

export interface SearchOptions {
  limit?: number;
  threshold?: number;
  patientId?: string;
  dateFrom?: Date;
  dateTo?: Date;
  includeKnowledge?: boolean;
  category?: string;
}

// ============================================================================
// Semantic Search
// ============================================================================

export async function searchConsultations(
  query: string,
  psychiatristId: string,
  options: SearchOptions = {}
): Promise<SearchResult[]> {
  const { limit = 10, threshold = 0.5, patientId, dateFrom, dateTo } = options;

  // Get user's embedding config
  const embeddingConfig = await getUserEmbeddingConfig(psychiatristId);

  // Generate query embedding
  const queryEmbedding = await generateEmbedding(query, embeddingConfig || undefined);

  if (!queryEmbedding) {
    // Fallback to keyword search if embeddings unavailable
    return keywordSearch(query, psychiatristId, options);
  }

  // Build the pgvector similarity search query
  try {
    const embeddingStr = `[${queryEmbedding.embedding.join(',')}]`;

    // Build WHERE clause parts
    let whereClause = `WHERE c."psychiatristId" = '${psychiatristId}' AND cs.embedding IS NOT NULL`;
    if (patientId) {
      whereClause += ` AND c."patientId" = '${patientId}'`;
    }
    if (dateFrom) {
      whereClause += ` AND c."createdAt" >= '${dateFrom.toISOString()}'`;
    }
    if (dateTo) {
      whereClause += ` AND c."createdAt" <= '${dateTo.toISOString()}'`;
    }

    // Search consultation summaries with vector similarity
    const results = await prisma.$queryRawUnsafe<
      Array<{
        id: string;
        consultation_id: string;
        chief_complaint: string | null;
        summary: string;
        diagnosis: string | null;
        treatment: string | null;
        next_steps: string | null;
        similarity: number;
        patient_id: string;
        patient_first_name: string;
        patient_last_name: string;
        created_at: Date;
      }>
    >(`
      SELECT
        cs.id,
        cs."consultationId" as consultation_id,
        cs."chiefComplaint" as chief_complaint,
        cs.summary,
        cs.diagnosis,
        cs.treatment,
        cs."nextSteps" as next_steps,
        1 - (cs.embedding <=> '${embeddingStr}'::vector) as similarity,
        p.id as patient_id,
        p."firstName" as patient_first_name,
        p."lastName" as patient_last_name,
        c."createdAt" as created_at
      FROM consultation_summaries cs
      JOIN consultations c ON cs."consultationId" = c.id
      JOIN patients p ON c."patientId" = p.id
      ${whereClause}
      ORDER BY similarity DESC
      LIMIT ${limit}
    `);

    return results
      .filter((r) => r.similarity >= threshold)
      .map((r) => ({
        id: r.id,
        type: 'consultation' as const,
        content: [r.chief_complaint, r.summary, r.diagnosis, r.treatment, r.next_steps]
          .filter(Boolean)
          .join('\n\n'),
        score: r.similarity,
        metadata: {
          patientId: r.patient_id,
          patientName: `${r.patient_first_name} ${r.patient_last_name}`,
          consultationId: r.consultation_id,
          consultationDate: r.created_at,
          diagnosis: r.diagnosis || undefined,
        },
      }));
  } catch (error) {
    console.error('Vector search error:', error);
    // Fallback to keyword search
    return keywordSearch(query, psychiatristId, options);
  }
}

// ============================================================================
// Keyword Search (Fallback)
// ============================================================================

async function keywordSearch(
  query: string,
  psychiatristId: string,
  options: SearchOptions
): Promise<SearchResult[]> {
  const { limit = 10, patientId, dateFrom, dateTo } = options;

  // Split query into keywords
  const keywords = query
    .toLowerCase()
    .split(/\s+/)
    .filter((k) => k.length > 2);

  if (keywords.length === 0) {
    // Return recent consultations if no meaningful keywords
    const recentSummaries = await prisma.consultationSummary.findMany({
      where: {
        consultation: {
          psychiatristId,
          ...(patientId && { patientId }),
        },
      },
      take: limit,
      include: {
        consultation: {
          include: {
            patient: {
              select: { id: true, firstName: true, lastName: true },
            },
          },
        },
      },
      orderBy: { createdAt: 'desc' },
    });

    return recentSummaries.map((s, index) => ({
      id: s.id,
      type: 'consultation' as const,
      content: [s.chiefComplaint, s.summary, s.diagnosis, s.treatment, s.nextSteps]
        .filter(Boolean)
        .join('\n\n'),
      score: 1 - index * 0.05,
      metadata: {
        patientId: s.consultation.patient.id,
        patientName: `${s.consultation.patient.firstName} ${s.consultation.patient.lastName}`,
        consultationId: s.consultationId,
        consultationDate: s.consultation.createdAt,
        diagnosis: s.diagnosis || undefined,
      },
    }));
  }

  // Build search conditions for each field
  const searchConditions = keywords.flatMap((keyword) => [
    { chiefComplaint: { contains: keyword, mode: 'insensitive' as const } },
    { summary: { contains: keyword, mode: 'insensitive' as const } },
    { diagnosis: { contains: keyword, mode: 'insensitive' as const } },
    { treatment: { contains: keyword, mode: 'insensitive' as const } },
    { nextSteps: { contains: keyword, mode: 'insensitive' as const } },
  ]);

  // Search summaries
  const summaries = await prisma.consultationSummary.findMany({
    where: {
      consultation: {
        psychiatristId,
        ...(patientId && { patientId }),
        ...(dateFrom && { createdAt: { gte: dateFrom } }),
        ...(dateTo && { createdAt: { lte: dateTo } }),
      },
      OR: searchConditions,
    },
    take: limit,
    include: {
      consultation: {
        include: {
          patient: {
            select: { id: true, firstName: true, lastName: true },
          },
        },
      },
    },
    orderBy: { createdAt: 'desc' },
  });

  return summaries.map((s, index) => ({
    id: s.id,
    type: 'consultation' as const,
    content: [s.chiefComplaint, s.summary, s.diagnosis, s.treatment, s.nextSteps]
      .filter(Boolean)
      .join('\n\n'),
    score: 1 - index * 0.05,
    metadata: {
      patientId: s.consultation.patient.id,
      patientName: `${s.consultation.patient.firstName} ${s.consultation.patient.lastName}`,
      consultationId: s.consultationId,
      consultationDate: s.consultation.createdAt,
      diagnosis: s.diagnosis || undefined,
    },
  }));
}

// ============================================================================
// Patient Search
// ============================================================================

export async function searchPatients(
  query: string,
  psychiatristId: string,
  limit = 5
): Promise<
  Array<{
    id: string;
    name: string;
    phone: string;
    lastVisit?: Date;
    diagnosis?: string;
  }>
> {
  const keywords = query
    .toLowerCase()
    .split(/\s+/)
    .filter((k) => k.length > 1);

  if (keywords.length === 0) {
    // Return recent patients
    const patients = await prisma.patient.findMany({
      where: { psychiatristId, isActive: true },
      take: limit,
      orderBy: { updatedAt: 'desc' },
      include: {
        consultations: {
          take: 1,
          orderBy: { createdAt: 'desc' },
          include: { summary: { select: { diagnosis: true } } },
        },
      },
    });

    return patients.map((p) => ({
      id: p.id,
      name: `${p.firstName} ${p.lastName}`,
      phone: p.phone,
      lastVisit: p.consultations[0]?.createdAt,
      diagnosis: p.consultations[0]?.summary?.diagnosis || p.previousDiagnosis || undefined,
    }));
  }

  const patients = await prisma.patient.findMany({
    where: {
      psychiatristId,
      isActive: true,
      OR: keywords.flatMap((keyword) => [
        { firstName: { contains: keyword, mode: 'insensitive' } },
        { lastName: { contains: keyword, mode: 'insensitive' } },
        { phone: { contains: keyword } },
        { previousDiagnosis: { contains: keyword, mode: 'insensitive' } },
      ]),
    },
    take: limit,
    include: {
      consultations: {
        take: 1,
        orderBy: { createdAt: 'desc' },
        include: { summary: { select: { diagnosis: true } } },
      },
    },
  });

  return patients.map((p) => ({
    id: p.id,
    name: `${p.firstName} ${p.lastName}`,
    phone: p.phone,
    lastVisit: p.consultations[0]?.createdAt,
    diagnosis: p.consultations[0]?.summary?.diagnosis || p.previousDiagnosis || undefined,
  }));
}

// ============================================================================
// Context Builder for RAG
// ============================================================================

export function buildRAGContext(results: SearchResult[]): string {
  if (results.length === 0) {
    return 'No relevant records found in the database.';
  }

  // Separate results by type
  const consultations = results.filter((r) => r.type === 'consultation');
  const knowledge = results.filter((r) => r.type === 'knowledge');

  const parts: string[] = [];

  // Add consultation results
  if (consultations.length > 0) {
    const consultationParts = consultations.map((r, index) => {
      const header = `[Patient Record ${index + 1}] Patient: ${r.metadata.patientName}`;
      const date = r.metadata.consultationDate
        ? ` | Date: ${r.metadata.consultationDate.toLocaleDateString()}`
        : '';
      const diagnosis = r.metadata.diagnosis ? ` | Diagnosis: ${r.metadata.diagnosis}` : '';

      return `${header}${date}${diagnosis}\n${r.content}`;
    });
    parts.push('=== PATIENT RECORDS ===\n' + consultationParts.join('\n\n---\n\n'));
  }

  // Add knowledge base results
  if (knowledge.length > 0) {
    const knowledgeParts = knowledge.map((r, index) => {
      const header = `[Knowledge ${index + 1}] ${r.metadata.documentTitle || 'Document'}`;
      const category = r.metadata.category ? ` | Category: ${r.metadata.category}` : '';

      return `${header}${category}\n${r.content}`;
    });
    parts.push('=== KNOWLEDGE BASE ===\n' + knowledgeParts.join('\n\n---\n\n'));
  }

  return parts.join('\n\n');
}

// ============================================================================
// Knowledge Base Search
// ============================================================================

export async function searchKnowledgeBase(
  query: string,
  psychiatristId: string,
  options: { limit?: number; threshold?: number; category?: string } = {}
): Promise<SearchResult[]> {
  const { limit = 5, threshold = 0.5, category } = options;

  // Get user's embedding config
  const embeddingConfig = await getUserEmbeddingConfig(psychiatristId);

  // Generate query embedding
  const queryEmbedding = await generateEmbedding(query, embeddingConfig || undefined);

  if (!queryEmbedding) {
    // Fallback to keyword search
    return keywordSearchKnowledge(query, psychiatristId, { limit, category });
  }

  try {
    const embeddingStr = `[${queryEmbedding.embedding.join(',')}]`;

    // Build WHERE clause
    let whereClause = `WHERE kd."psychiatristId" = '${psychiatristId}' AND kd.status = 'COMPLETED' AND dc.embedding IS NOT NULL`;
    if (category) {
      whereClause += ` AND kd.category = '${category}'`;
    }

    // Search document chunks with vector similarity
    const results = await prisma.$queryRawUnsafe<
      Array<{
        chunk_id: string;
        document_id: string;
        content: string;
        chunk_index: number;
        similarity: number;
        doc_title: string;
        doc_category: string | null;
      }>
    >(`
      SELECT
        dc.id as chunk_id,
        dc."documentId" as document_id,
        dc.content,
        dc."chunkIndex" as chunk_index,
        1 - (dc.embedding <=> '${embeddingStr}'::vector) as similarity,
        kd.title as doc_title,
        kd.category as doc_category
      FROM document_chunks dc
      JOIN knowledge_documents kd ON dc."documentId" = kd.id
      ${whereClause}
      ORDER BY similarity DESC
      LIMIT ${limit}
    `);

    return results
      .filter((r) => r.similarity >= threshold)
      .map((r) => ({
        id: r.chunk_id,
        type: 'knowledge' as const,
        content: r.content,
        score: r.similarity,
        metadata: {
          documentId: r.document_id,
          documentTitle: r.doc_title,
          category: r.doc_category || undefined,
          chunkIndex: r.chunk_index,
        },
      }));
  } catch (error) {
    console.error('Knowledge base vector search error:', error);
    return keywordSearchKnowledge(query, psychiatristId, { limit, category });
  }
}

async function keywordSearchKnowledge(
  query: string,
  psychiatristId: string,
  options: { limit?: number; category?: string }
): Promise<SearchResult[]> {
  const { limit = 5, category } = options;

  const keywords = query
    .toLowerCase()
    .split(/\s+/)
    .filter((k) => k.length > 2);

  if (keywords.length === 0) {
    return [];
  }

  const chunks = await prisma.documentChunk.findMany({
    where: {
      document: {
        psychiatristId,
        status: 'COMPLETED',
        ...(category && { category }),
      },
      OR: keywords.map((keyword) => ({
        content: { contains: keyword, mode: 'insensitive' as const },
      })),
    },
    take: limit,
    include: {
      document: {
        select: { id: true, title: true, category: true },
      },
    },
    orderBy: { chunkIndex: 'asc' },
  });

  return chunks.map((c, index) => ({
    id: c.id,
    type: 'knowledge' as const,
    content: c.content,
    score: 1 - index * 0.1,
    metadata: {
      documentId: c.document.id,
      documentTitle: c.document.title,
      category: c.document.category || undefined,
      chunkIndex: c.chunkIndex,
    },
  }));
}

// ============================================================================
// Combined Search
// ============================================================================

export async function searchAll(
  query: string,
  psychiatristId: string,
  options: SearchOptions = {}
): Promise<{
  consultations: SearchResult[];
  knowledge: SearchResult[];
  patients: Awaited<ReturnType<typeof searchPatients>>;
}> {
  const { includeKnowledge = true } = options;

  const [consultations, knowledge, patients] = await Promise.all([
    searchConsultations(query, psychiatristId, options),
    includeKnowledge
      ? searchKnowledgeBase(query, psychiatristId, {
          limit: options.limit || 5,
          threshold: options.threshold,
          category: options.category,
        })
      : Promise.resolve([]),
    searchPatients(query, psychiatristId, 3),
  ]);

  return { consultations, knowledge, patients };
}
