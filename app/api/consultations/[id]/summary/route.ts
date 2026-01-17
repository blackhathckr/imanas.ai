/**
 * Consultation Summary API
 *
 * POST /api/consultations/[id]/summary - Generate AI summary using BYOK
 * GET /api/consultations/[id]/summary - Get summary
 * PATCH /api/consultations/[id]/summary - Update summary
 * DELETE /api/consultations/[id]/summary - Delete summary (for regeneration)
 */

import { NextRequest, NextResponse } from 'next/server';
import { generateText } from 'ai';
import { prisma } from '@/lib/db/prisma';
import { auth } from '@/lib/auth/auth-options';
import { z } from 'zod';
import { ZodError } from 'zod';
import { getUserProviderForPurpose, getProviderByName, getLanguageModel, trackTokenUsage, AIProvider } from '@/lib/ai/providers';
import { embedSummary } from '@/lib/ai/embedding-service';

interface RouteParams {
  params: Promise<{ id: string }>;
}

// ============================================================================
// Schemas
// ============================================================================

const updateSummarySchema = z.object({
  chiefComplaint: z.string().max(1000).optional(),
  summary: z.string().max(10000).optional(),
  diagnosis: z.string().max(500).optional(),
  treatment: z.string().max(5000).optional(),
  medications: z.string().max(2000).optional(),
  followUpNotes: z.string().max(2000).optional(),
  nextSteps: z.string().max(3000).optional(),
  keywords: z.array(z.string()).optional(),
});

// ============================================================================
// GET /api/consultations/[id]/summary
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

    const consultation = await prisma.consultation.findFirst({
      where: {
        id,
        psychiatristId: session.user.id,
      },
      include: {
        summary: true,
      },
    });

    if (!consultation) {
      return NextResponse.json({ error: 'Consultation not found' }, { status: 404 });
    }

    if (!consultation.summary) {
      return NextResponse.json({ error: 'No summary found' }, { status: 404 });
    }

    return NextResponse.json(consultation.summary);
  } catch (error) {
    console.error('Error fetching summary:', error);
    return NextResponse.json(
      { error: 'Failed to fetch summary' },
      { status: 500 }
    );
  }
}

// ============================================================================
// POST /api/consultations/[id]/summary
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

    // Parse request body for optional provider/model override
    let requestProvider: string | undefined;
    let requestModel: string | undefined;
    try {
      const body = await request.json();
      requestProvider = body.provider;
      requestModel = body.model;
    } catch {
      // No body provided, use defaults
    }

    // Get user's AI provider (BYOK)
    // If user selected a specific provider/model in UI, use that; otherwise use preferences
    let providerConfig;
    if (requestProvider) {
      providerConfig = await getProviderByName(
        session.user.id,
        requestProvider as AIProvider,
        requestModel
      );
    } else {
      providerConfig = await getUserProviderForPurpose(session.user.id, 'summary');
    }

    if (!providerConfig) {
      return NextResponse.json(
        { error: 'No API key configured. Please add an API key in Settings.' },
        { status: 400 }
      );
    }

    // Get consultation with transcript and patient
    const consultation = await prisma.consultation.findFirst({
      where: {
        id,
        psychiatristId: session.user.id,
      },
      include: {
        transcript: true,
        patient: true,
        summary: true,
      },
    });

    if (!consultation) {
      return NextResponse.json({ error: 'Consultation not found' }, { status: 404 });
    }

    // Check if content is available
    const hasContent = consultation.transcript?.fullText || consultation.notes;
    if (!hasContent) {
      return NextResponse.json(
        { error: 'No transcript or notes available to generate summary' },
        { status: 400 }
      );
    }

    // Check if summary already exists
    if (consultation.summary) {
      return NextResponse.json(
        { error: 'Summary already exists. Delete it first to regenerate.' },
        { status: 409 }
      );
    }

    console.log(`[Summary] Generating for consultation ${id} using ${providerConfig.provider}`);

    // Build the prompt
    const prompt = buildSummaryPrompt(
      consultation.transcript?.fullText || '',
      consultation.notes || '',
      consultation.patient
    );

    // Get the language model from BYOK config
    const model = getLanguageModel(providerConfig);

    // Generate summary using AI SDK
    const result = await generateText({
      model,
      system: `You are a psychiatric documentation assistant. Generate accurate, professional clinical summaries in JSON format.

IMPORTANT: You MUST respond with valid JSON only. No markdown, no explanation, just JSON.`,
      prompt,
      temperature: 0.3,
    });

    console.log(`[Summary] AI response received, length: ${result.text.length}`);

    // Parse the AI response
    let summaryData;
    try {
      // Try to extract JSON from the response
      const jsonMatch = result.text.match(/\{[\s\S]*\}/);
      if (jsonMatch) {
        summaryData = JSON.parse(jsonMatch[0]);
      } else {
        throw new Error('No JSON found in response');
      }
    } catch (parseError) {
      console.error('[Summary] Failed to parse AI response:', parseError);
      console.error('[Summary] Raw response:', result.text);
      return NextResponse.json(
        { error: 'Failed to parse AI response. Please try again.' },
        { status: 500 }
      );
    }

    // Create summary record with correct schema fields
    const createdSummary = await prisma.consultationSummary.create({
      data: {
        consultationId: id,
        chiefComplaint: summaryData.chiefComplaint || null,
        summary: summaryData.summary || summaryData.clinicalSummary || 'Summary generated.',
        keywords: summaryData.keywords || [],
        diagnosis: summaryData.diagnosis || null,
        treatment: summaryData.treatment || summaryData.treatmentPlan || null,
        medications: summaryData.medications || null,
        followUpNotes: summaryData.followUpNotes || summaryData.followUp || null,
        nextSteps: summaryData.nextSteps || null,
        generatedAt: new Date(),
      },
    });

    // Track token usage
    const inputTokens = result.usage?.promptTokens || 0;
    const outputTokens = result.usage?.completionTokens || 0;

    if (inputTokens > 0 || outputTokens > 0) {
      await trackTokenUsage(
        session.user.id,
        providerConfig.provider,
        providerConfig.model || 'default',
        inputTokens,
        outputTokens,
        'summary_generation'
      );
    }

    // Create audit log
    await prisma.auditLog.create({
      data: {
        userId: session.user.id,
        action: 'CREATE',
        entityType: 'ConsultationSummary',
        entityId: createdSummary.id,
        changes: { generated: true, provider: providerConfig.provider },
      },
    });

    // Generate embedding for RAG (mandatory - don't just catch and ignore)
    console.log(`[Summary] Generating embedding for RAG search...`);
    const embeddingResult = await embedSummary(createdSummary.id);
    if (!embeddingResult.success) {
      console.warn(`[Summary] Embedding generation failed: ${embeddingResult.error}`);
      // Log but don't fail the request - embedding can be retried later
    } else {
      console.log(`[Summary] Embedding generated successfully`);
    }

    return NextResponse.json(createdSummary, { status: 201 });
  } catch (error) {
    console.error('Error generating summary:', error);
    return NextResponse.json(
      { error: error instanceof Error ? error.message : 'Failed to generate summary' },
      { status: 500 }
    );
  }
}

// ============================================================================
// PATCH /api/consultations/[id]/summary
// ============================================================================

export async function PATCH(request: NextRequest, { params }: RouteParams) {
  try {
    const session = await auth();
    const { id } = await params;

    if (!session?.user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    if (session.user.role !== 'PSYCHIATRIST') {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }

    const consultation = await prisma.consultation.findFirst({
      where: {
        id,
        psychiatristId: session.user.id,
      },
      include: {
        summary: true,
      },
    });

    if (!consultation) {
      return NextResponse.json({ error: 'Consultation not found' }, { status: 404 });
    }

    if (!consultation.summary) {
      return NextResponse.json({ error: 'No summary found to update' }, { status: 404 });
    }

    const body = await request.json();
    const validatedData = updateSummarySchema.parse(body);

    const updatedSummary = await prisma.consultationSummary.update({
      where: { id: consultation.summary.id },
      data: {
        ...validatedData,
        editedAt: new Date(),
      },
    });

    // Re-generate embedding after edit
    console.log(`[Summary] Re-generating embedding after edit...`);
    embedSummary(updatedSummary.id).catch((err) => {
      console.error('[Summary] Failed to regenerate embedding:', err);
    });

    await prisma.auditLog.create({
      data: {
        userId: session.user.id,
        action: 'UPDATE',
        entityType: 'ConsultationSummary',
        entityId: updatedSummary.id,
        changes: validatedData,
      },
    });

    return NextResponse.json(updatedSummary);
  } catch (error) {
    console.error('Error updating summary:', error);

    if (error instanceof ZodError) {
      return NextResponse.json(
        {
          error: 'Validation failed',
          details: error.errors.map((e) => ({
            field: e.path.join('.'),
            message: e.message,
          })),
        },
        { status: 400 }
      );
    }

    return NextResponse.json(
      { error: 'Failed to update summary' },
      { status: 500 }
    );
  }
}

// ============================================================================
// DELETE /api/consultations/[id]/summary
// ============================================================================

export async function DELETE(request: NextRequest, { params }: RouteParams) {
  try {
    const session = await auth();
    const { id } = await params;

    if (!session?.user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    if (session.user.role !== 'PSYCHIATRIST') {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }

    const consultation = await prisma.consultation.findFirst({
      where: {
        id,
        psychiatristId: session.user.id,
      },
      include: {
        summary: true,
      },
    });

    if (!consultation) {
      return NextResponse.json({ error: 'Consultation not found' }, { status: 404 });
    }

    if (!consultation.summary) {
      return NextResponse.json({ error: 'No summary to delete' }, { status: 404 });
    }

    await prisma.consultationSummary.delete({
      where: { id: consultation.summary.id },
    });

    await prisma.auditLog.create({
      data: {
        userId: session.user.id,
        action: 'DELETE',
        entityType: 'ConsultationSummary',
        entityId: consultation.summary.id,
        changes: { deleted: true },
      },
    });

    return NextResponse.json({ message: 'Summary deleted successfully' });
  } catch (error) {
    console.error('Error deleting summary:', error);
    return NextResponse.json(
      { error: 'Failed to delete summary' },
      { status: 500 }
    );
  }
}

// ============================================================================
// Build Summary Prompt
// ============================================================================

interface PatientInfo {
  firstName: string;
  lastName: string;
  gender?: string | null;
  dateOfBirth?: Date | null;
  medicalHistory?: string | null;
  previousDiagnosis?: string | null;
  currentMedications?: string | null;
}

function buildSummaryPrompt(
  transcript: string,
  notes: string,
  patient: PatientInfo
): string {
  const age = patient.dateOfBirth
    ? new Date().getFullYear() - new Date(patient.dateOfBirth).getFullYear()
    : 'Unknown';

  return `Generate a clinical summary for the following psychiatric consultation.

Patient Information:
- Name: ${patient.firstName} ${patient.lastName}
- Age: ${age}
- Gender: ${patient.gender || 'Not specified'}
- Previous Diagnosis: ${patient.previousDiagnosis || 'None documented'}
- Current Medications: ${patient.currentMedications || 'None documented'}
- Medical History: ${patient.medicalHistory || 'None documented'}

Consultation Transcript:
${transcript || 'No transcript available'}

Doctor's Notes:
${notes || 'No notes available'}

Generate a JSON response with these exact fields:
{
  "chiefComplaint": "1-2 sentence description of main concern",
  "summary": "Comprehensive clinical summary including history of present illness, mental status observations, and assessment",
  "keywords": ["keyword1", "keyword2", "keyword3"],
  "diagnosis": "Provisional or confirmed diagnosis",
  "treatment": "Treatment plan including therapy recommendations",
  "medications": "Medication changes or new prescriptions",
  "followUpNotes": "Follow-up care instructions",
  "nextSteps": "Specific action items and next steps"
}

Respond with valid JSON only, no markdown formatting.`;
}
