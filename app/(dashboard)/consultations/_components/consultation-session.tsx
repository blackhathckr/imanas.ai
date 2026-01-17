'use client';

/**
 * Consultation Session Component
 *
 * Main component for conducting a consultation with audio recording.
 * Features ElevenLabs audio visualizers for enhanced UX.
 */

import { useState, useRef, useEffect, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import {
  Mic,
  MicOff,
  Play,
  Pause,
  Square,
  Save,
  Upload,
  Loader2,
  Clock,
  User,
  FileText,
  AlertCircle,
  CheckCircle,
  Sparkles,
} from 'lucide-react';
import { toast } from 'sonner';
import { format } from 'date-fns';

import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import { BarVisualizer, type AgentState } from '@/components/ui/bar-visualizer';
import { LiveWaveform } from '@/components/ui/live-waveform';
import { ShimmeringText } from '@/components/ui/shimmering-text';

// ============================================================================
// Types
// ============================================================================

interface Patient {
  id: string;
  firstName: string;
  lastName: string;
  phone: string;
  gender?: string | null;
  dateOfBirth?: Date | null;
  medicalHistory?: string | null;
  previousDiagnosis?: string | null;
  currentMedications?: string | null;
}

interface Appointment {
  id: string;
  scheduledAt: Date;
  type: string;
  reasonForVisit?: string | null;
}

interface ConsultationSessionProps {
  patient?: Patient | null;
  appointment?: Appointment | null;
  patients?: { id: string; firstName: string; lastName: string; phone: string }[];
}

type RecordingState = 'idle' | 'recording' | 'paused' | 'stopped';

// ============================================================================
// Component
// ============================================================================

export function ConsultationSession({
  patient: initialPatient,
  appointment,
  patients = [],
}: ConsultationSessionProps) {
  const router = useRouter();

  // State
  const [patient, setPatient] = useState<Patient | null>(initialPatient || null);
  const [selectedPatientId, setSelectedPatientId] = useState<string>(initialPatient?.id || '');
  const [notes, setNotes] = useState('');
  const [recordingState, setRecordingState] = useState<RecordingState>('idle');
  const [recordingTime, setRecordingTime] = useState(0);
  const [audioBlob, setAudioBlob] = useState<Blob | null>(null);
  const [audioUrl, setAudioUrl] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [showEndDialog, setShowEndDialog] = useState(false);
  const [consultationId, setConsultationId] = useState<string | null>(null);
  const [transcriptionStatus, setTranscriptionStatus] = useState<'idle' | 'processing' | 'completed' | 'failed'>('idle');

  // Refs
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const audioChunksRef = useRef<Blob[]>([]);
  const timerRef = useRef<NodeJS.Timeout | null>(null);
  const mimeTypeRef = useRef<string>('audio/webm');
  const audioContextRef = useRef<AudioContext | null>(null);
  const analyserRef = useRef<AnalyserNode | null>(null);
  const [audioLevel, setAudioLevel] = useState(0);
  const [mediaStream, setMediaStream] = useState<MediaStream | null>(null);

  // Get visualizer state based on recording state
  const getVisualizerState = (): AgentState => {
    switch (recordingState) {
      case 'recording':
        return 'listening';
      case 'paused':
        return 'thinking';
      case 'stopped':
        return 'speaking';
      default:
        return 'initializing';
    }
  };

  // Format time
  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };

  // Get supported MIME type for audio recording
  const getSupportedMimeType = (): string => {
    const types = [
      'audio/webm;codecs=opus',
      'audio/webm',
      'audio/mp4',
      'audio/ogg;codecs=opus',
      'audio/ogg',
    ];

    for (const type of types) {
      if (MediaRecorder.isTypeSupported(type)) {
        return type;
      }
    }
    return ''; // Let browser choose default
  };

  // Start recording
  const startRecording = async () => {
    try {
      console.log('[Recording] Requesting microphone access...');

      // Simple audio constraints - don't be too restrictive
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: true
      });

      // Store stream for visualizers
      setMediaStream(stream);

      console.log('[Recording] Got stream, tracks:', stream.getAudioTracks().map(t => ({
        label: t.label,
        enabled: t.enabled,
        muted: t.muted,
        readyState: t.readyState
      })));

      // Set up audio level monitoring
      const audioContext = new AudioContext();
      const analyser = audioContext.createAnalyser();
      const source = audioContext.createMediaStreamSource(stream);
      source.connect(analyser);
      analyser.fftSize = 256;
      audioContextRef.current = audioContext;
      analyserRef.current = analyser;

      // Monitor audio levels
      const dataArray = new Uint8Array(analyser.frequencyBinCount);
      const checkAudioLevel = () => {
        if (analyserRef.current && audioContextRef.current) {
          analyserRef.current.getByteFrequencyData(dataArray);
          const avg = dataArray.reduce((a, b) => a + b, 0) / dataArray.length;
          setAudioLevel(avg);
          requestAnimationFrame(checkAudioLevel);
        }
      };

      // Get best supported MIME type
      const mimeType = getSupportedMimeType();
      mimeTypeRef.current = mimeType || 'audio/webm';
      console.log('[Recording] Using MIME type:', mimeTypeRef.current);

      const mediaRecorderOptions: MediaRecorderOptions = {};
      if (mimeType) {
        mediaRecorderOptions.mimeType = mimeType;
      }

      const mediaRecorder = new MediaRecorder(stream, mediaRecorderOptions);
      console.log('[Recording] MediaRecorder created, state:', mediaRecorder.state);

      audioChunksRef.current = [];

      mediaRecorder.ondataavailable = (event) => {
        console.log('[Recording] Data available, size:', event.data.size);
        if (event.data.size > 0) {
          audioChunksRef.current.push(event.data);
        }
      };

      mediaRecorder.onerror = (event) => {
        console.error('[Recording] MediaRecorder error:', event);
      };

      mediaRecorder.onstop = () => {
        console.log('[Recording] Stopped, chunks:', audioChunksRef.current.length);
        const blob = new Blob(audioChunksRef.current, { type: mimeTypeRef.current });
        console.log('[Recording] Created blob, size:', blob.size);
        setAudioBlob(blob);
        setAudioUrl(URL.createObjectURL(blob));

        // Stop all tracks
        stream.getTracks().forEach((track) => track.stop());

        // Clean up audio context
        if (audioContextRef.current) {
          audioContextRef.current.close();
          audioContextRef.current = null;
        }
        setAudioLevel(0);
        setMediaStream(null);
      };

      mediaRecorderRef.current = mediaRecorder;
      mediaRecorder.start(1000); // Capture in 1-second chunks
      console.log('[Recording] Started, state:', mediaRecorder.state);

      setRecordingState('recording');

      // Start audio level monitoring
      checkAudioLevel();

      // Start timer
      timerRef.current = setInterval(() => {
        setRecordingTime((prev) => prev + 1);
      }, 1000);

      toast.success('Recording started');
    } catch (error) {
      console.error('[Recording] Error:', error);
      toast.error(`Microphone error: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  };

  // Pause recording
  const pauseRecording = () => {
    if (mediaRecorderRef.current && recordingState === 'recording') {
      mediaRecorderRef.current.pause();
      setRecordingState('paused');

      if (timerRef.current) {
        clearInterval(timerRef.current);
      }
    }
  };

  // Resume recording
  const resumeRecording = () => {
    if (mediaRecorderRef.current && recordingState === 'paused') {
      mediaRecorderRef.current.resume();
      setRecordingState('recording');

      timerRef.current = setInterval(() => {
        setRecordingTime((prev) => prev + 1);
      }, 1000);
    }
  };

  // Stop recording
  const stopRecording = () => {
    if (mediaRecorderRef.current) {
      mediaRecorderRef.current.stop();
      setRecordingState('stopped');

      if (timerRef.current) {
        clearInterval(timerRef.current);
      }
    }
  };

  // Create consultation
  const createConsultation = async () => {
    if (!patient) {
      toast.error('Please select a patient');
      return null;
    }

    try {
      const response = await fetch('/api/consultations', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          patientId: patient.id,
          appointmentId: appointment?.id,
          notes,
        }),
      });

      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.error || 'Failed to create consultation');
      }

      const consultation = await response.json();
      setConsultationId(consultation.id);
      return consultation;
    } catch (error) {
      console.error('Error creating consultation:', error);
      toast.error(error instanceof Error ? error.message : 'Failed to create consultation');
      return null;
    }
  };

  // Get file extension from MIME type
  const getFileExtension = (mimeType: string): string => {
    if (mimeType.includes('webm')) return 'webm';
    if (mimeType.includes('mp4')) return 'mp4';
    if (mimeType.includes('ogg')) return 'ogg';
    return 'webm';
  };

  // Upload audio
  const uploadAudio = async (consultationId: string) => {
    if (!audioBlob) return;

    try {
      const extension = getFileExtension(mimeTypeRef.current);
      const formData = new FormData();
      formData.append('audio', audioBlob, `consultation-${consultationId}.${extension}`);
      formData.append('duration', recordingTime.toString());
      formData.append('mimeType', mimeTypeRef.current);

      const response = await fetch(`/api/consultations/${consultationId}/audio`, {
        method: 'POST',
        body: formData,
      });

      if (!response.ok) {
        throw new Error('Failed to upload audio');
      }

      return await response.json();
    } catch (error) {
      console.error('Error uploading audio:', error);
      throw error;
    }
  };

  // Start transcription
  const startTranscription = async (consultationId: string) => {
    try {
      setTranscriptionStatus('processing');

      const response = await fetch(`/api/consultations/${consultationId}/transcribe`, {
        method: 'POST',
      });

      if (!response.ok) {
        throw new Error('Failed to start transcription');
      }

      // Poll for completion
      pollTranscription(consultationId);
    } catch (error) {
      console.error('Error starting transcription:', error);
      setTranscriptionStatus('failed');
    }
  };

  // Poll transcription status
  const pollTranscription = useCallback(async (consultationId: string) => {
    const checkStatus = async () => {
      try {
        const response = await fetch(`/api/consultations/${consultationId}/transcribe`);

        if (response.ok) {
          const data = await response.json();

          if (data.status === 'COMPLETED') {
            setTranscriptionStatus('completed');
            return true;
          } else if (data.status === 'FAILED') {
            setTranscriptionStatus('failed');
            return true;
          }
        }
        return false;
      } catch {
        return false;
      }
    };

    // Poll every 3 seconds for up to 5 minutes
    let attempts = 0;
    const maxAttempts = 100;

    const poll = async () => {
      const done = await checkStatus();
      if (!done && attempts < maxAttempts) {
        attempts++;
        setTimeout(poll, 3000);
      }
    };

    poll();
  }, []);

  // End consultation
  const endConsultation = async () => {
    setIsSubmitting(true);

    try {
      // Create consultation if not exists
      let consultation = consultationId ? { id: consultationId } : await createConsultation();

      if (!consultation) {
        setIsSubmitting(false);
        return;
      }

      // Upload audio if recorded
      if (audioBlob) {
        await uploadAudio(consultation.id);
        toast.success('Audio uploaded successfully');

        // Start transcription
        await startTranscription(consultation.id);
      }

      // Update consultation status
      await fetch(`/api/consultations/${consultation.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          status: 'COMPLETED',
          notes,
        }),
      });

      toast.success('Consultation saved successfully');
      router.push(`/consultations/${consultation.id}`);
    } catch (error) {
      console.error('Error ending consultation:', error);
      toast.error('Failed to save consultation');
    } finally {
      setIsSubmitting(false);
    }
  };

  // Handle patient selection
  const handlePatientSelect = (patientId: string) => {
    setSelectedPatientId(patientId);
    const selected = patients.find((p) => p.id === patientId);
    if (selected) {
      setPatient(selected as Patient);
    }
  };

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      if (timerRef.current) {
        clearInterval(timerRef.current);
      }
      if (audioUrl) {
        URL.revokeObjectURL(audioUrl);
      }
    };
  }, [audioUrl]);

  return (
    <div className="grid gap-6 lg:grid-cols-3">
      {/* Main Content */}
      <div className="lg:col-span-2 space-y-6">
        {/* Patient Selection (if not pre-selected) */}
        {!initialPatient && patients.length > 0 && (
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <User className="h-5 w-5" />
                Select Patient
              </CardTitle>
            </CardHeader>
            <CardContent>
              <Select value={selectedPatientId} onValueChange={handlePatientSelect}>
                <SelectTrigger>
                  <SelectValue placeholder="Choose a patient" />
                </SelectTrigger>
                <SelectContent>
                  {patients.map((p) => (
                    <SelectItem key={p.id} value={p.id}>
                      {p.firstName} {p.lastName} - {p.phone}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </CardContent>
          </Card>
        )}

        {/* Recording Section */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Mic className="h-5 w-5" />
              Audio Recording
            </CardTitle>
            <CardDescription>
              Record the consultation session for transcription
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-6">
            {/* Timer Display */}
            <div className="flex items-center justify-center">
              <div className="text-center">
                <div className="text-5xl font-mono font-bold tabular-nums">
                  {formatTime(recordingTime)}
                </div>
                <p className="text-sm text-muted-foreground mt-2">
                  {recordingState === 'idle' && 'Ready to record'}
                  {recordingState === 'recording' && 'Recording in progress'}
                  {recordingState === 'paused' && 'Recording paused'}
                  {recordingState === 'stopped' && 'Recording complete'}
                </p>
              </div>
            </div>

            {/* Audio Visualizers */}
            {(recordingState === 'recording' || recordingState === 'paused') && (
              <div className="space-y-4">
                {/* Bar Visualizer */}
                <div className="flex justify-center">
                  <BarVisualizer
                    state={getVisualizerState()}
                    mediaStream={mediaStream}
                    barCount={24}
                    minHeight={10}
                    maxHeight={100}
                    className="h-24 w-full max-w-md"
                  />
                </div>

                {/* Live Waveform */}
                <LiveWaveform
                  active={recordingState === 'recording'}
                  processing={recordingState === 'paused'}
                  height={60}
                  barWidth={3}
                  barGap={2}
                  mode="scrolling"
                  fadeEdges={true}
                  barColor="hsl(var(--primary))"
                  historySize={100}
                />

                {/* Recording Status */}
                <div className="flex items-center justify-center gap-2">
                  <span className="relative flex h-3 w-3">
                    <span className={`animate-ping absolute inline-flex h-full w-full rounded-full ${recordingState === 'recording' ? 'bg-red-400' : 'bg-yellow-400'} opacity-75`}></span>
                    <span className={`relative inline-flex rounded-full h-3 w-3 ${recordingState === 'recording' ? 'bg-red-500' : 'bg-yellow-500'}`}></span>
                  </span>
                  <span className={`text-sm font-medium ${recordingState === 'recording' ? 'text-red-600' : 'text-yellow-600'}`}>
                    {recordingState === 'recording' ? 'Recording' : 'Paused'}
                  </span>
                </div>

                {audioLevel < 5 && recordingState === 'recording' && (
                  <p className="text-xs text-amber-600 text-center">No audio detected - check your microphone</p>
                )}
              </div>
            )}

            {/* Idle State Visualizer */}
            {recordingState === 'idle' && (
              <div className="flex justify-center">
                <BarVisualizer
                  state="initializing"
                  demo={true}
                  barCount={24}
                  minHeight={10}
                  maxHeight={40}
                  className="h-16 w-full max-w-md opacity-50"
                />
              </div>
            )}

            {/* Controls */}
            <div className="flex items-center justify-center gap-4">
              {recordingState === 'idle' && (
                <Button
                  size="lg"
                  onClick={startRecording}
                  disabled={!patient}
                  className="h-16 w-16 rounded-full"
                >
                  <Mic className="h-6 w-6" />
                </Button>
              )}

              {recordingState === 'recording' && (
                <>
                  <Button
                    size="lg"
                    variant="outline"
                    onClick={pauseRecording}
                    className="h-16 w-16 rounded-full"
                  >
                    <Pause className="h-6 w-6" />
                  </Button>
                  <Button
                    size="lg"
                    variant="destructive"
                    onClick={stopRecording}
                    className="h-16 w-16 rounded-full"
                  >
                    <Square className="h-6 w-6" />
                  </Button>
                </>
              )}

              {recordingState === 'paused' && (
                <>
                  <Button
                    size="lg"
                    onClick={resumeRecording}
                    className="h-16 w-16 rounded-full"
                  >
                    <Play className="h-6 w-6" />
                  </Button>
                  <Button
                    size="lg"
                    variant="destructive"
                    onClick={stopRecording}
                    className="h-16 w-16 rounded-full"
                  >
                    <Square className="h-6 w-6" />
                  </Button>
                </>
              )}
            </div>

            {/* Audio Playback */}
            {audioUrl && recordingState === 'stopped' && (
              <div className="p-4 bg-muted rounded-lg">
                <p className="text-sm font-medium mb-2">Recording Preview</p>
                <audio src={audioUrl} controls className="w-full" />
              </div>
            )}
          </CardContent>
        </Card>

        {/* Notes Section */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <FileText className="h-5 w-5" />
              Session Notes
            </CardTitle>
            <CardDescription>
              Add notes during or after the consultation
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Textarea
              placeholder="Enter your notes here... Include observations, patient statements, mental status exam findings, etc."
              className="min-h-[200px]"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
            />
          </CardContent>
        </Card>

        {/* Action Buttons */}
        <div className="flex items-center justify-end gap-4">
          <Button
            variant="outline"
            onClick={() => router.back()}
            disabled={isSubmitting}
          >
            Cancel
          </Button>
          <Button
            onClick={() => setShowEndDialog(true)}
            disabled={!patient || isSubmitting}
          >
            {isSubmitting ? (
              <>
                <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                Saving...
              </>
            ) : (
              <>
                <Save className="h-4 w-4 mr-2" />
                End Consultation
              </>
            )}
          </Button>
        </div>
      </div>

      {/* Sidebar */}
      <div className="space-y-6">
        {/* Patient Info */}
        {patient && (
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <User className="h-5 w-5" />
                Patient
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex items-center gap-4">
                <div className="flex h-12 w-12 items-center justify-center rounded-full bg-primary/10 text-primary font-bold">
                  {patient.firstName[0]}
                  {patient.lastName[0]}
                </div>
                <div>
                  <p className="font-semibold">
                    {patient.firstName} {patient.lastName}
                  </p>
                  <p className="text-sm text-muted-foreground">{patient.phone}</p>
                </div>
              </div>

              {patient.previousDiagnosis && (
                <div>
                  <p className="text-sm font-medium text-muted-foreground">Previous Diagnosis</p>
                  <p className="text-sm">{patient.previousDiagnosis}</p>
                </div>
              )}

              {patient.currentMedications && (
                <div>
                  <p className="text-sm font-medium text-muted-foreground">Current Medications</p>
                  <p className="text-sm">{patient.currentMedications}</p>
                </div>
              )}
            </CardContent>
          </Card>
        )}

        {/* Appointment Info */}
        {appointment && (
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Clock className="h-5 w-5" />
                Appointment
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-sm text-muted-foreground">Scheduled</span>
                <span className="text-sm font-medium">
                  {format(new Date(appointment.scheduledAt), 'PPp')}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-sm text-muted-foreground">Type</span>
                <Badge variant="outline">{appointment.type.replace('_', ' ')}</Badge>
              </div>
              {appointment.reasonForVisit && (
                <div>
                  <p className="text-sm text-muted-foreground">Reason</p>
                  <p className="text-sm">{appointment.reasonForVisit}</p>
                </div>
              )}
            </CardContent>
          </Card>
        )}

        {/* Processing Status */}
        {transcriptionStatus !== 'idle' && (
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Sparkles className="h-5 w-5" />
                Processing
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex items-center gap-3">
                {transcriptionStatus === 'processing' && (
                  <>
                    <Loader2 className="h-5 w-5 animate-spin text-blue-500" />
                    <ShimmeringText
                      text="Transcribing audio..."
                      className="text-sm"
                      duration={2}
                    />
                  </>
                )}
                {transcriptionStatus === 'completed' && (
                  <>
                    <CheckCircle className="h-5 w-5 text-green-500" />
                    <span className="text-sm text-green-600 font-medium">Transcription complete</span>
                  </>
                )}
                {transcriptionStatus === 'failed' && (
                  <>
                    <AlertCircle className="h-5 w-5 text-red-500" />
                    <span className="text-sm text-red-600">Transcription failed</span>
                  </>
                )}
              </div>
              {transcriptionStatus === 'processing' && (
                <Progress value={33} className="h-2" />
              )}
            </CardContent>
          </Card>
        )}

        {/* Tips */}
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Recording Tips</CardTitle>
          </CardHeader>
          <CardContent className="text-sm text-muted-foreground space-y-2">
            <p>• Ensure good microphone placement</p>
            <p>• Minimize background noise</p>
            <p>• Speak clearly for better transcription</p>
            <p>• Pause recording if discussing sensitive matters</p>
          </CardContent>
        </Card>
      </div>

      {/* End Consultation Dialog */}
      <AlertDialog open={showEndDialog} onOpenChange={setShowEndDialog}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>End Consultation</AlertDialogTitle>
            <AlertDialogDescription>
              This will save the consultation, upload the recording (if any), and start the transcription process.
              Are you sure you want to end this consultation?
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Continue Session</AlertDialogCancel>
            <AlertDialogAction onClick={endConsultation}>
              End & Save
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
