'use client';

/**
 * Synced Transcript Component
 *
 * Displays transcript synchronized with audio playback.
 * Words/segments highlight as they're spoken.
 */

import { useState, useEffect, useRef, useMemo } from 'react';
import { Play, Pause, SkipBack, SkipForward } from 'lucide-react';

import { Button } from '@/components/ui/button';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Slider } from '@/components/ui/slider';
import { cn } from '@/lib/utils';

// ============================================================================
// Types
// ============================================================================

interface TranscriptSegment {
  start: number; // Start time in seconds
  end: number; // End time in seconds
  text: string;
  speaker?: string;
}

interface SyncedTranscriptProps {
  audioUrl: string;
  segments?: TranscriptSegment[];
  fullText?: string;
  className?: string;
}

// ============================================================================
// Component
// ============================================================================

export function SyncedTranscript({
  audioUrl,
  segments,
  fullText,
  className,
}: SyncedTranscriptProps) {
  const audioRef = useRef<HTMLAudioElement>(null);
  const scrollAreaRef = useRef<HTMLDivElement>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [activeSegmentIndex, setActiveSegmentIndex] = useState<number | null>(null);

  // Parse segments or create from fullText
  const parsedSegments = useMemo<TranscriptSegment[]>(() => {
    if (segments && segments.length > 0) {
      return segments;
    }
    // If no segments, create a single segment with full text
    if (fullText) {
      return [{ start: 0, end: duration || 0, text: fullText }];
    }
    return [];
  }, [segments, fullText, duration]);

  // Format time as MM:SS
  const formatTime = (seconds: number) => {
    if (!Number.isFinite(seconds) || seconds < 0) return '0:00';
    const mins = Math.floor(seconds / 60);
    const secs = Math.floor(seconds % 60);
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  // Audio event handlers
  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;

    const handleTimeUpdate = () => setCurrentTime(audio.currentTime);
    const handleDurationChange = () => {
      if (Number.isFinite(audio.duration) && audio.duration > 0) {
        setDuration(audio.duration);
      }
    };
    const handleEnded = () => setIsPlaying(false);
    const handlePlay = () => setIsPlaying(true);
    const handlePause = () => setIsPlaying(false);

    audio.addEventListener('timeupdate', handleTimeUpdate);
    audio.addEventListener('loadedmetadata', handleDurationChange);
    audio.addEventListener('durationchange', handleDurationChange);
    audio.addEventListener('ended', handleEnded);
    audio.addEventListener('play', handlePlay);
    audio.addEventListener('pause', handlePause);

    // Check if already loaded
    if (audio.readyState >= 1) {
      handleDurationChange();
    }

    return () => {
      audio.removeEventListener('timeupdate', handleTimeUpdate);
      audio.removeEventListener('loadedmetadata', handleDurationChange);
      audio.removeEventListener('durationchange', handleDurationChange);
      audio.removeEventListener('ended', handleEnded);
      audio.removeEventListener('play', handlePlay);
      audio.removeEventListener('pause', handlePause);
    };
  }, []);

  // Update active segment based on current time
  useEffect(() => {
    const index = parsedSegments.findIndex(
      (seg) => currentTime >= seg.start && currentTime < seg.end
    );
    setActiveSegmentIndex(index >= 0 ? index : null);
  }, [currentTime, parsedSegments]);

  // Auto-scroll to active segment
  useEffect(() => {
    if (activeSegmentIndex === null || !scrollAreaRef.current) return;

    const activeElement = scrollAreaRef.current.querySelector(
      `[data-segment-index="${activeSegmentIndex}"]`
    );
    if (activeElement) {
      activeElement.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
  }, [activeSegmentIndex]);

  // Playback controls
  const togglePlayPause = () => {
    if (!audioRef.current) return;
    if (isPlaying) {
      audioRef.current.pause();
    } else {
      audioRef.current.play();
    }
  };

  const handleSeek = (value: number[]) => {
    if (!audioRef.current) return;
    audioRef.current.currentTime = value[0];
    setCurrentTime(value[0]);
  };

  const skip = (seconds: number) => {
    if (!audioRef.current) return;
    audioRef.current.currentTime = Math.max(0, Math.min(duration, currentTime + seconds));
  };

  const seekToSegment = (index: number) => {
    if (!audioRef.current || !parsedSegments[index]) return;
    const segment = parsedSegments[index];
    audioRef.current.currentTime = segment.start;
    setCurrentTime(segment.start);
    if (!isPlaying) {
      audioRef.current.play();
    }
  };

  // No content to display
  if (parsedSegments.length === 0) {
    return (
      <div className="flex items-center justify-center py-8 text-muted-foreground">
        No transcript available
      </div>
    );
  }

  return (
    <div className={cn('flex flex-col gap-4', className)}>
      <audio ref={audioRef} src={audioUrl} preload="metadata" />

      {/* Playback Controls */}
      <div className="flex items-center gap-4">
        <Button variant="ghost" size="icon" onClick={() => skip(-10)} className="h-8 w-8">
          <SkipBack className="h-4 w-4" />
        </Button>

        <Button
          variant="default"
          size="icon"
          onClick={togglePlayPause}
          className="h-10 w-10 rounded-full"
        >
          {isPlaying ? (
            <Pause className="h-5 w-5" />
          ) : (
            <Play className="h-5 w-5 ml-0.5" />
          )}
        </Button>

        <Button variant="ghost" size="icon" onClick={() => skip(10)} className="h-8 w-8">
          <SkipForward className="h-4 w-4" />
        </Button>

        <div className="flex-1 flex items-center gap-2">
          <span className="text-xs text-muted-foreground w-10">{formatTime(currentTime)}</span>
          <Slider
            value={[currentTime]}
            min={0}
            max={duration || 100}
            step={0.1}
            onValueChange={handleSeek}
            className="flex-1"
          />
          <span className="text-xs text-muted-foreground w-10">{formatTime(duration)}</span>
        </div>
      </div>

      {/* Transcript */}
      <ScrollArea ref={scrollAreaRef} className="h-64 rounded-md border p-4">
        <div className="space-y-2">
          {parsedSegments.map((segment, index) => {
            const isActive = index === activeSegmentIndex;
            const isPast = activeSegmentIndex !== null && index < activeSegmentIndex;
            const speakerLabel = segment.speaker
              ? segment.speaker === 'doctor'
                ? 'Dr'
                : segment.speaker === 'patient'
                  ? 'Pt'
                  : segment.speaker.charAt(0).toUpperCase()
              : null;

            return (
              <button
                key={index}
                data-segment-index={index}
                onClick={() => seekToSegment(index)}
                className={cn(
                  'flex items-start gap-2 w-full text-left px-2 py-1 rounded transition-colors',
                  isActive && 'bg-primary/10 text-primary',
                  isPast && 'text-muted-foreground',
                  !isActive && !isPast && 'text-foreground hover:bg-muted/50'
                )}
              >
                {speakerLabel && (
                  <span
                    className={cn(
                      'flex-shrink-0 w-6 h-6 rounded-full flex items-center justify-center text-xs font-medium',
                      segment.speaker === 'doctor'
                        ? 'bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400'
                        : 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400'
                    )}
                  >
                    {speakerLabel}
                  </span>
                )}
                <span className={cn('flex-1 text-sm', isActive && 'font-medium')}>
                  {segment.text}
                </span>
                <span className="flex-shrink-0 text-xs text-muted-foreground">
                  {formatTime(segment.start)}
                </span>
              </button>
            );
          })}
        </div>
      </ScrollArea>
    </div>
  );
}
