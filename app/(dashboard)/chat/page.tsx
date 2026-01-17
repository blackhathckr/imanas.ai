/**
 * AI Chat Assistant Page
 *
 * Chat interface to query patient data using RAG.
 */

import { redirect } from 'next/navigation';

import { auth } from '@/lib/auth/auth-options';
import { prisma } from '@/lib/db/prisma';
import { ChatInterface } from './_components/chat-interface';

async function getRecentSessions(psychiatristId: string) {
  return prisma.chatSession.findMany({
    where: { psychiatristId },
    orderBy: { updatedAt: 'desc' },
    take: 10,
    include: {
      _count: {
        select: { messages: true },
      },
    },
  });
}

export default async function ChatPage() {
  const session = await auth();

  if (!session?.user) {
    redirect('/login');
  }

  if (session.user.role !== 'PSYCHIATRIST') {
    redirect('/patient');
  }

  const recentSessions = await getRecentSessions(session.user.id);

  return <ChatInterface recentSessions={recentSessions} />;
}
