/**
 * Knowledge Base Page
 *
 * Manage documents for RAG-enhanced AI queries.
 */

import { redirect } from 'next/navigation';

import { auth } from '@/lib/auth/auth-options';
import { prisma } from '@/lib/db/prisma';
import { KnowledgeBaseInterface } from './_components/knowledge-base-interface';

async function getDocuments(psychiatristId: string) {
  return prisma.knowledgeDocument.findMany({
    where: { psychiatristId },
    orderBy: { createdAt: 'desc' },
    take: 50,
    include: {
      _count: { select: { chunks: true } },
    },
  });
}

async function getCategories(psychiatristId: string) {
  const docs = await prisma.knowledgeDocument.findMany({
    where: { psychiatristId, category: { not: null } },
    select: { category: true },
    distinct: ['category'],
  });
  return docs.map((d) => d.category!).filter(Boolean);
}

async function getStats(psychiatristId: string) {
  const [totalDocs, processedDocs, totalChunks, pendingJobs] = await Promise.all([
    prisma.knowledgeDocument.count({ where: { psychiatristId } }),
    prisma.knowledgeDocument.count({ where: { psychiatristId, status: 'COMPLETED' } }),
    prisma.documentChunk.count({ where: { document: { psychiatristId } } }),
    prisma.embeddingJob.count({ where: { psychiatristId, status: 'pending' } }),
  ]);

  // Get embedded summaries count
  const embeddedSummaries = await prisma.$queryRaw<[{ count: bigint }]>`
    SELECT COUNT(*) as count
    FROM consultation_summaries cs
    JOIN consultations c ON cs."consultationId" = c.id
    WHERE c."psychiatristId" = ${psychiatristId}
    AND cs.embedding IS NOT NULL
  `;

  const totalSummaries = await prisma.consultationSummary.count({
    where: { consultation: { psychiatristId } },
  });

  return {
    totalDocuments: totalDocs,
    processedDocuments: processedDocs,
    totalChunks,
    pendingJobs,
    embeddedSummaries: Number(embeddedSummaries[0].count),
    totalSummaries,
  };
}

export default async function KnowledgeBasePage() {
  const session = await auth();

  if (!session?.user) {
    redirect('/login');
  }

  if (session.user.role !== 'PSYCHIATRIST') {
    redirect('/patient');
  }

  const [documents, categories, stats] = await Promise.all([
    getDocuments(session.user.id),
    getCategories(session.user.id),
    getStats(session.user.id),
  ]);

  return (
    <div className="flex flex-1 flex-col gap-6">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Knowledge Base</h1>
        <p className="text-muted-foreground">
          Add documents to enhance AI responses with clinical guidelines, research, and protocols
        </p>
      </div>

      {/* Knowledge Base Interface */}
      <KnowledgeBaseInterface
        initialDocuments={documents}
        categories={categories}
        stats={stats}
      />
    </div>
  );
}
