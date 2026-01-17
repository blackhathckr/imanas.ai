/**
 * Consultation Audio API
 *
 * POST /api/consultations/[id]/audio - Upload audio recording
 */

import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/db/prisma';
import { auth } from '@/lib/auth/auth-options';
import { writeFile, mkdir } from 'fs/promises';
import path from 'path';

interface RouteParams {
  params: Promise<{ id: string }>;
}

// ============================================================================
// POST /api/consultations/[id]/audio
// ============================================================================

export async function POST(request: NextRequest, { params }: RouteParams) {
  try {
    const session = await auth();
    const { id } = await params;

    if (!session?.user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    if (session.user.role !== 'PSYCHIATRIST') {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }

    // Verify consultation exists and belongs to user
    const consultation = await prisma.consultation.findFirst({
      where: {
        id,
        psychiatristId: session.user.id,
      },
    });

    if (!consultation) {
      return NextResponse.json({ error: 'Consultation not found' }, { status: 404 });
    }

    // Get form data with audio file
    const formData = await request.formData();
    const audioFile = formData.get('audio') as File | null;
    const duration = formData.get('duration') as string | null;

    if (!audioFile) {
      return NextResponse.json({ error: 'No audio file provided' }, { status: 400 });
    }

    // Validate file type (check if type starts with allowed base types)
    const allowedTypes = ['audio/webm', 'audio/mp3', 'audio/mpeg', 'audio/wav', 'audio/ogg', 'audio/mp4'];
    const isValidType = allowedTypes.some(type => audioFile.type.startsWith(type));
    if (!isValidType) {
      return NextResponse.json(
        { error: `Invalid audio file type: ${audioFile.type}. Allowed: webm, mp3, mp4, wav, ogg` },
        { status: 400 }
      );
    }

    // Validate file size (max 100MB)
    const maxSize = 100 * 1024 * 1024;
    if (audioFile.size > maxSize) {
      return NextResponse.json(
        { error: 'File too large. Maximum size is 100MB' },
        { status: 400 }
      );
    }

    // Create uploads directory if it doesn't exist
    const uploadsDir = path.join(process.cwd(), 'uploads', 'audio');
    await mkdir(uploadsDir, { recursive: true });

    // Generate unique filename
    const ext = audioFile.name.split('.').pop() || 'webm';
    const filename = `${id}-${Date.now()}.${ext}`;
    const filepath = path.join(uploadsDir, filename);

    // Write file to disk
    const bytes = await audioFile.arrayBuffer();
    await writeFile(filepath, Buffer.from(bytes));

    // Update consultation with recording info
    const audioUrl = `/api/uploads/audio/${filename}`;
    const audioDuration = duration ? parseInt(duration, 10) : null;

    await prisma.consultation.update({
      where: { id },
      data: {
        audioUrl,
        audioDuration,
      },
    });

    // Create audit log
    await prisma.auditLog.create({
      data: {
        userId: session.user.id,
        action: 'UPDATE',
        entityType: 'Consultation',
        entityId: id,
        changes: {
          audioUploaded: true,
          audioDuration,
        },
      },
    });

    return NextResponse.json({
      message: 'Audio uploaded successfully',
      audioUrl,
      audioDuration,
    });
  } catch (error) {
    console.error('Error uploading audio:', error);
    return NextResponse.json(
      { error: 'Failed to upload audio' },
      { status: 500 }
    );
  }
}
