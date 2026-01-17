/**
 * Document Processor
 *
 * Handles document ingestion, text extraction, and processing for the Knowledge Base.
 * Supports PDF, TXT, Markdown, HTML, and URL content.
 */

import { prisma } from '@/lib/db/prisma';
import { embedDocument } from './embedding-service';
import { getUserEmbeddingConfig } from './embeddings';

// ============================================================================
// Types
// ============================================================================

export interface DocumentInput {
  title: string;
  description?: string;
  category?: string;
  tags?: string[];
}

export interface FileUploadInput extends DocumentInput {
  file: File | Buffer;
  fileName: string;
  mimeType: string;
}

export interface TextInput extends DocumentInput {
  content: string;
}

export interface UrlInput extends DocumentInput {
  url: string;
}

export interface ProcessedDocument {
  id: string;
  title: string;
  status: string;
  totalChunks: number;
}

// ============================================================================
// Text Extraction
// ============================================================================

/**
 * Extract text from a file buffer based on MIME type
 */
export async function extractTextFromFile(
  buffer: Buffer,
  mimeType: string
): Promise<string> {
  let text: string;

  switch (mimeType) {
    case 'text/plain':
    case 'text/markdown':
      text = buffer.toString('utf-8');
      break;

    case 'text/html':
      text = extractTextFromHtml(buffer.toString('utf-8'));
      break;

    case 'application/pdf':
      // PDF extraction already sanitizes
      return extractTextFromPdf(buffer);

    case 'application/vnd.openxmlformats-officedocument.wordprocessingml.document':
      text = await extractTextFromDocx(buffer);
      break;

    default:
      // Try to parse as plain text
      text = buffer.toString('utf-8');
  }

  // Sanitize all text to remove null bytes and invalid characters
  return sanitizeText(text);
}

/**
 * Extract text from HTML content
 */
function extractTextFromHtml(html: string): string {
  // Remove script and style elements
  let text = html.replace(/<script[^>]*>[\s\S]*?<\/script>/gi, '');
  text = text.replace(/<style[^>]*>[\s\S]*?<\/style>/gi, '');

  // Remove HTML tags
  text = text.replace(/<[^>]+>/g, ' ');

  // Decode HTML entities
  text = text
    .replace(/&nbsp;/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'");

  // Clean up whitespace
  text = text.replace(/\s+/g, ' ').trim();

  return text;
}

/**
 * Sanitize text for PostgreSQL - remove null bytes and invalid UTF-8 sequences
 */
function sanitizeText(text: string): string {
  // Remove null bytes (0x00) which PostgreSQL doesn't accept
  let sanitized = text.replace(/\0/g, '');

  // Remove other control characters except newlines and tabs
  sanitized = sanitized.replace(/[\x00-\x08\x0B\x0C\x0E-\x1F\x7F]/g, '');

  // Normalize whitespace
  sanitized = sanitized.replace(/\s+/g, ' ').trim();

  return sanitized;
}

/**
 * Extract text from PDF (simplified - in production use pdf-parse or similar)
 */
async function extractTextFromPdf(buffer: Buffer): Promise<string> {
  try {
    // Dynamic import to avoid bundling issues
    const pdfParseModule = await import('pdf-parse');
    const pdfParse = pdfParseModule.default || pdfParseModule;
    const data = await pdfParse(buffer);
    return sanitizeText(data.text);
  } catch (error) {
    console.warn('PDF parsing failed, attempting basic extraction:', error);
    // Fallback: try to extract readable text from PDF bytes
    const text = buffer.toString('utf-8');
    // Extract text between common PDF text markers
    const matches = text.match(/\((.*?)\)/g);
    if (matches) {
      return sanitizeText(matches.map((m) => m.slice(1, -1)).join(' '));
    }
    throw new Error('Could not extract text from PDF. Please install pdf-parse: pnpm add pdf-parse');
  }
}

/**
 * Extract text from DOCX (simplified - in production use mammoth or similar)
 */
async function extractTextFromDocx(buffer: Buffer): Promise<string> {
  try {
    // Dynamic import
    const mammothModule = await import('mammoth');
    const mammoth = mammothModule.default || mammothModule;
    const result = await mammoth.extractRawText({ buffer });
    return sanitizeText(result.value);
  } catch (error) {
    console.warn('DOCX parsing failed:', error);
    throw new Error('Could not extract text from DOCX. Please install mammoth: pnpm add mammoth');
  }
}

/**
 * Fetch and extract text from a URL
 */
export async function fetchUrlContent(url: string): Promise<string> {
  try {
    const response = await fetch(url, {
      headers: {
        'User-Agent': 'Mozilla/5.0 (compatible; ImanasBot/1.0; Knowledge Base Indexer)',
      },
    });

    if (!response.ok) {
      throw new Error(`Failed to fetch URL: ${response.status} ${response.statusText}`);
    }

    const contentType = response.headers.get('content-type') || '';
    const text = await response.text();

    if (contentType.includes('text/html')) {
      return extractTextFromHtml(text);
    }

    return text;
  } catch (error) {
    console.error('Error fetching URL:', error);
    throw new Error(`Failed to fetch URL content: ${error instanceof Error ? error.message : 'Unknown error'}`);
  }
}

// ============================================================================
// Document Ingestion
// ============================================================================

/**
 * Create a document from uploaded file
 */
export async function ingestFile(
  psychiatristId: string,
  input: FileUploadInput
): Promise<ProcessedDocument> {
  const { file, fileName, mimeType, title, description, category, tags } = input;

  // Convert File to Buffer if needed
  let buffer: Buffer;
  if (Buffer.isBuffer(file)) {
    buffer = file;
  } else {
    // File object
    const arrayBuffer = await (file as File).arrayBuffer();
    buffer = Buffer.from(arrayBuffer);
  }

  // Determine document type
  let docType: 'PDF' | 'TXT' | 'MARKDOWN' | 'DOCX' | 'HTML' = 'TXT';
  if (mimeType === 'application/pdf') docType = 'PDF';
  else if (mimeType === 'text/markdown' || fileName.endsWith('.md')) docType = 'MARKDOWN';
  else if (mimeType === 'text/html') docType = 'HTML';
  else if (mimeType.includes('wordprocessingml')) docType = 'DOCX';

  // Extract text content
  const content = await extractTextFromFile(buffer, mimeType);

  // Create document record
  const document = await prisma.knowledgeDocument.create({
    data: {
      psychiatristId,
      title,
      description,
      type: docType,
      status: 'PENDING',
      fileName,
      fileSize: buffer.length,
      mimeType,
      content,
      category,
      tags: tags || [],
    },
  });

  // Process document immediately (chunk + embed)
  // Get user's embedding config (Mistral or OpenAI)
  const embeddingConfig = await getUserEmbeddingConfig(psychiatristId);

  // Process in background but don't block the response
  embedDocument(document.id, embeddingConfig || undefined).then((result) => {
    if (result.success) {
      console.log(`[Document] Successfully processed ${document.id} with ${embeddingConfig?.provider || 'no'} embeddings`);
    } else {
      console.error(`[Document] Failed to process ${document.id}:`, result.error);
    }
  }).catch((err) => {
    console.error(`[Document] Error processing ${document.id}:`, err);
  });

  return {
    id: document.id,
    title: document.title,
    status: 'PROCESSING', // It's being processed now
    totalChunks: 0,
  };
}

/**
 * Create a document from plain text
 */
export async function ingestText(
  psychiatristId: string,
  input: TextInput
): Promise<ProcessedDocument> {
  const { content, title, description, category, tags } = input;

  const document = await prisma.knowledgeDocument.create({
    data: {
      psychiatristId,
      title,
      description,
      type: 'MANUAL',
      status: 'PENDING',
      content: sanitizeText(content),
      category,
      tags: tags || [],
    },
  });

  // Process document immediately with user's embedding provider
  const embeddingConfig = await getUserEmbeddingConfig(psychiatristId);
  embedDocument(document.id, embeddingConfig || undefined).catch((err) => {
    console.error(`[Document] Error processing ${document.id}:`, err);
  });

  return {
    id: document.id,
    title: document.title,
    status: 'PROCESSING',
    totalChunks: 0,
  };
}

/**
 * Create a document from URL
 */
export async function ingestUrl(
  psychiatristId: string,
  input: UrlInput
): Promise<ProcessedDocument> {
  const { url, title, description, category, tags } = input;

  // Fetch URL content
  const content = await fetchUrlContent(url);

  const document = await prisma.knowledgeDocument.create({
    data: {
      psychiatristId,
      title: title || new URL(url).hostname,
      description,
      type: 'URL',
      status: 'PENDING',
      sourceUrl: url,
      content: sanitizeText(content),
      category,
      tags: tags || [],
    },
  });

  // Process document immediately with user's embedding provider
  const embeddingConfig = await getUserEmbeddingConfig(psychiatristId);
  embedDocument(document.id, embeddingConfig || undefined).catch((err) => {
    console.error(`[Document] Error processing ${document.id}:`, err);
  });

  return {
    id: document.id,
    title: document.title,
    status: 'PROCESSING',
    totalChunks: 0,
  };
}

// ============================================================================
// Document Management
// ============================================================================

/**
 * List documents for a psychiatrist
 */
export async function listDocuments(
  psychiatristId: string,
  options: {
    category?: string;
    status?: string;
    search?: string;
    limit?: number;
    offset?: number;
  } = {}
) {
  const { category, status, search, limit = 20, offset = 0 } = options;

  const where: Record<string, unknown> = { psychiatristId };

  if (category) where.category = category;
  if (status) where.status = status;
  if (search) {
    where.OR = [
      { title: { contains: search, mode: 'insensitive' } },
      { description: { contains: search, mode: 'insensitive' } },
    ];
  }

  const [documents, total] = await Promise.all([
    prisma.knowledgeDocument.findMany({
      where,
      orderBy: { createdAt: 'desc' },
      take: limit,
      skip: offset,
      include: {
        _count: { select: { chunks: true } },
      },
    }),
    prisma.knowledgeDocument.count({ where }),
  ]);

  return {
    documents: documents.map((doc) => ({
      id: doc.id,
      title: doc.title,
      description: doc.description,
      type: doc.type,
      status: doc.status,
      category: doc.category,
      tags: doc.tags,
      fileSize: doc.fileSize,
      totalChunks: doc._count.chunks,
      createdAt: doc.createdAt,
      processedAt: doc.processedAt,
    })),
    total,
    limit,
    offset,
  };
}

/**
 * Get a single document with chunks
 */
export async function getDocument(psychiatristId: string, documentId: string) {
  const document = await prisma.knowledgeDocument.findFirst({
    where: { id: documentId, psychiatristId },
    include: {
      chunks: {
        orderBy: { chunkIndex: 'asc' },
        select: {
          id: true,
          chunkIndex: true,
          content: true,
          tokenCount: true,
          pageNumber: true,
        },
      },
    },
  });

  return document;
}

/**
 * Delete a document and its chunks
 */
export async function deleteDocument(
  psychiatristId: string,
  documentId: string
): Promise<boolean> {
  const result = await prisma.knowledgeDocument.deleteMany({
    where: { id: documentId, psychiatristId },
  });

  return result.count > 0;
}

/**
 * Update document metadata
 */
export async function updateDocument(
  psychiatristId: string,
  documentId: string,
  data: Partial<DocumentInput>
) {
  return prisma.knowledgeDocument.updateMany({
    where: { id: documentId, psychiatristId },
    data: {
      ...(data.title && { title: data.title }),
      ...(data.description !== undefined && { description: data.description }),
      ...(data.category !== undefined && { category: data.category }),
      ...(data.tags && { tags: data.tags }),
    },
  });
}

/**
 * Reprocess a failed document
 */
export async function reprocessDocument(
  psychiatristId: string,
  documentId: string
): Promise<boolean> {
  const document = await prisma.knowledgeDocument.findFirst({
    where: { id: documentId, psychiatristId },
  });

  if (!document) return false;

  // Reset status and queue for reprocessing
  await prisma.knowledgeDocument.update({
    where: { id: documentId },
    data: {
      status: 'PENDING',
      errorMessage: null,
    },
  });

  await queueEmbeddingJob(psychiatristId, 'document', documentId, 2);

  return true;
}

/**
 * Get document categories for a psychiatrist
 */
export async function getDocumentCategories(psychiatristId: string): Promise<string[]> {
  const documents = await prisma.knowledgeDocument.findMany({
    where: { psychiatristId, category: { not: null } },
    select: { category: true },
    distinct: ['category'],
  });

  return documents.map((d) => d.category!).filter(Boolean);
}
