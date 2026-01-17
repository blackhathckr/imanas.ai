/**
 * Transcription API
 *
 * POST /api/consultations/[id]/transcribe - Start transcription with Whisper
 * GET /api/consultations/[id]/transcribe - Get transcription result
 */

import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/db/prisma';
import { auth } from '@/lib/auth/auth-options';
import { readFile } from 'fs/promises';
import path from 'path';

interface RouteParams {
  params: Promise<{ id: string }>;
}

// ============================================================================
// POST /api/consultations/[id]/transcribe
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

    // Get consultation with recording
    const consultation = await prisma.consultation.findFirst({
      where: {
        id,
        psychiatristId: session.user.id,
      },
      include: {
        transcript: true,
      },
    });

    if (!consultation) {
      return NextResponse.json({ error: 'Consultation not found' }, { status: 404 });
    }

    if (!consultation.audioUrl) {
      return NextResponse.json(
        { error: 'No recording found for this consultation' },
        { status: 400 }
      );
    }

    // Check if transcription already exists
    if (consultation.transcript) {
      return NextResponse.json({
        message: 'Transcription already exists',
        transcript: consultation.transcript,
      });
    }

    // Start transcription process
    console.log(`[Transcription] Starting for consultation ${id}`);

    // Process transcription (runs async but we wait for it)
    const transcript = await processTranscription(id, consultation.audioUrl);

    return NextResponse.json({
      message: 'Transcription completed',
      transcript,
    });
  } catch (error) {
    console.error('Error starting transcription:', error);
    return NextResponse.json(
      { error: error instanceof Error ? error.message : 'Failed to transcribe' },
      { status: 500 }
    );
  }
}

// ============================================================================
// GET /api/consultations/[id]/transcribe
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

    // Get consultation with transcript
    const consultation = await prisma.consultation.findFirst({
      where: {
        id,
        psychiatristId: session.user.id,
      },
      include: {
        transcript: true,
      },
    });

    if (!consultation) {
      return NextResponse.json({ error: 'Consultation not found' }, { status: 404 });
    }

    if (!consultation.transcript) {
      return NextResponse.json(
        { error: 'No transcription found' },
        { status: 404 }
      );
    }

    return NextResponse.json({
      id: consultation.transcript.id,
      fullText: consultation.transcript.fullText,
      segments: consultation.transcript.segments,
      language: consultation.transcript.language,
      confidence: consultation.transcript.confidence,
      processedAt: consultation.transcript.processedAt,
      // For frontend polling compatibility
      status: consultation.transcript.fullText ? 'COMPLETED' : 'PROCESSING',
    });
  } catch (error) {
    console.error('Error fetching transcription:', error);
    return NextResponse.json(
      { error: 'Failed to fetch transcription' },
      { status: 500 }
    );
  }
}

// ============================================================================
// Transcription Process - Calls Whisper Docker
// ============================================================================

async function processTranscription(consultationId: string, audioUrl: string) {
  const whisperUrl = process.env.WHISPER_API_URL || 'http://localhost:9000/asr';

  // Convert URL path to disk path
  // audioUrl can be /api/uploads/audio/file.webm or /uploads/audio/file.webm
  const diskPath = audioUrl
    .replace('/api/uploads/', '/uploads/')
    .replace(/^\//, ''); // Remove leading slash
  const audioPath = path.join(process.cwd(), diskPath);
  console.log(`[Transcription] Reading audio file: ${audioPath}`);

  const audioBuffer = await readFile(audioPath);

  // Determine file extension
  const ext = path.extname(audioUrl).toLowerCase() || '.webm';

  // Create form data with audio file
  const formData = new FormData();
  const blob = new Blob([audioBuffer]);
  formData.append('audio_file', blob, `recording${ext}`);

  console.log(`[Transcription] Calling Whisper API at ${whisperUrl}`);

  // Call Whisper ASR API
  // Docs: https://github.com/ahmetoner/whisper-asr-webservice
  const response = await fetch(`${whisperUrl}?task=transcribe&output=json`, {
    method: 'POST',
    body: formData,
  });

  if (!response.ok) {
    const errorText = await response.text();
    throw new Error(`Whisper API error: ${response.status} - ${errorText}`);
  }

  const result = await response.json();
  console.log(`[Transcription] Whisper response received, text length: ${result.text?.length || 0}`);

  // Create transcript record
  const transcript = await prisma.transcript.create({
    data: {
      consultationId,
      fullText: result.text || '',
      language: result.language || 'en',
      confidence: typeof result.confidence === 'number' ? result.confidence : null,
      segments: result.segments || [],
      processedAt: new Date(),
    },
  });

  console.log(`[Transcription] Saved transcript ${transcript.id} for consultation ${consultationId}`);

  return transcript;
}
