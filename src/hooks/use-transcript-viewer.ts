"use client"

import { useCallback, useEffect, useMemo, useRef, useState } from "react"

// ============================================================================
// Types
// ============================================================================

/**
 * Character alignment model for transcript synchronization.
 * Compatible with ElevenLabs API response format.
 */
export interface CharacterAlignmentResponseModel {
  characters: string[]
  character_start_times_ms: number[]
  character_end_times_ms: number[]
}

export type TranscriptWord = {
  kind: "word"
  text: string
  startTime: number
  endTime: number
  segmentIndex: number
}

export type TranscriptGap = {
  kind: "gap"
  text: string
  segmentIndex: number
}

export type TranscriptSegment = TranscriptWord | TranscriptGap

export type SegmentComposer = (
  characters: CharacterAlignmentResponseModel["characters"],
  characterStartTimesMs: CharacterAlignmentResponseModel["character_start_times_ms"],
  characterEndTimesMs: CharacterAlignmentResponseModel["character_end_times_ms"]
) => TranscriptSegment[]

export type UseTranscriptViewerOptions = {
  alignment: CharacterAlignmentResponseModel
  hideAudioTags?: boolean
  segmentComposer?: SegmentComposer
  onPlay?: () => void
  onPause?: () => void
  onTimeUpdate?: (time: number) => void
  onEnded?: () => void
  onDurationChange?: (duration: number) => void
}

export type UseTranscriptViewerResult = {
  audioRef: React.RefObject<HTMLAudioElement | null>
  isPlaying: boolean
  currentTime: number
  duration: number
  segments: TranscriptSegment[]
  spokenSegments: TranscriptSegment[]
  unspokenSegments: TranscriptSegment[]
  currentWord: TranscriptWord | null
  play: () => void
  pause: () => void
  seekToTime: (time: number) => void
  startScrubbing: () => void
  endScrubbing: () => void
}

// ============================================================================
// Default Segment Composer
// ============================================================================

const defaultSegmentComposer: SegmentComposer = (
  characters,
  characterStartTimesMs,
  characterEndTimesMs
) => {
  const segments: TranscriptSegment[] = []
  let currentWord = ""
  let wordStartTime = 0
  let wordEndTime = 0
  let segmentIndex = 0

  for (let i = 0; i < characters.length; i++) {
    const char = characters[i]
    const startTime = characterStartTimesMs[i]
    const endTime = characterEndTimesMs[i]

    // Check if this is a word boundary (space or punctuation followed by space)
    if (char === " " || char === "\n" || char === "\t") {
      // Save the current word if we have one
      if (currentWord.length > 0) {
        segments.push({
          kind: "word",
          text: currentWord,
          startTime: wordStartTime / 1000, // Convert to seconds
          endTime: wordEndTime / 1000,
          segmentIndex: segmentIndex++,
        })
        currentWord = ""
      }

      // Add the gap
      segments.push({
        kind: "gap",
        text: char,
        segmentIndex: segmentIndex++,
      })
    } else {
      // Start a new word if needed
      if (currentWord.length === 0) {
        wordStartTime = startTime
      }
      currentWord += char
      wordEndTime = endTime
    }
  }

  // Don't forget the last word
  if (currentWord.length > 0) {
    segments.push({
      kind: "word",
      text: currentWord,
      startTime: wordStartTime / 1000,
      endTime: wordEndTime / 1000,
      segmentIndex: segmentIndex++,
    })
  }

  return segments
}

// ============================================================================
// Hook
// ============================================================================

export function useTranscriptViewer({
  alignment,
  hideAudioTags = true,
  segmentComposer = defaultSegmentComposer,
  onPlay,
  onPause,
  onTimeUpdate,
  onEnded,
  onDurationChange,
}: UseTranscriptViewerOptions): UseTranscriptViewerResult {
  const audioRef = useRef<HTMLAudioElement | null>(null)
  const [isPlaying, setIsPlaying] = useState(false)
  const [currentTime, setCurrentTime] = useState(0)
  const [duration, setDuration] = useState(0)
  const [isScrubbing, setIsScrubbing] = useState(false)
  const scrubTimeRef = useRef(0)

  // Compose segments from alignment data
  const segments = useMemo(() => {
    if (!alignment?.characters) return []

    let chars = alignment.characters
    let startTimes = alignment.character_start_times_ms
    let endTimes = alignment.character_end_times_ms

    // Filter out audio tags if requested
    if (hideAudioTags) {
      const filteredData: {
        chars: string[]
        startTimes: number[]
        endTimes: number[]
      } = {
        chars: [],
        startTimes: [],
        endTimes: [],
      }

      let inTag = false
      for (let i = 0; i < chars.length; i++) {
        if (chars[i] === "<") {
          inTag = true
        } else if (chars[i] === ">") {
          inTag = false
        } else if (!inTag) {
          filteredData.chars.push(chars[i])
          filteredData.startTimes.push(startTimes[i])
          filteredData.endTimes.push(endTimes[i])
        }
      }

      chars = filteredData.chars
      startTimes = filteredData.startTimes
      endTimes = filteredData.endTimes
    }

    return segmentComposer(chars, startTimes, endTimes)
  }, [alignment, hideAudioTags, segmentComposer])

  // Calculate spoken, unspoken, and current word based on time
  const { spokenSegments, unspokenSegments, currentWord } = useMemo(() => {
    const time = isScrubbing ? scrubTimeRef.current : currentTime

    const spoken: TranscriptSegment[] = []
    const unspoken: TranscriptSegment[] = []
    let current: TranscriptWord | null = null

    for (const segment of segments) {
      if (segment.kind === "gap") {
        // Gaps follow the previous word
        if (spoken.length > 0 || current) {
          spoken.push(segment)
        } else {
          unspoken.push(segment)
        }
      } else {
        // It's a word
        if (time >= segment.endTime) {
          spoken.push(segment)
        } else if (time >= segment.startTime && time < segment.endTime) {
          current = segment
        } else {
          unspoken.push(segment)
        }
      }
    }

    return {
      spokenSegments: spoken,
      unspokenSegments: unspoken,
      currentWord: current,
    }
  }, [segments, currentTime, isScrubbing])

  // Audio event handlers
  useEffect(() => {
    const audio = audioRef.current
    if (!audio) return

    const handlePlay = () => {
      setIsPlaying(true)
      onPlay?.()
    }

    const handlePause = () => {
      setIsPlaying(false)
      onPause?.()
    }

    const handleTimeUpdate = () => {
      if (!isScrubbing) {
        setCurrentTime(audio.currentTime)
        onTimeUpdate?.(audio.currentTime)
      }
    }

    const handleEnded = () => {
      setIsPlaying(false)
      onEnded?.()
    }

    const handleDurationChange = () => {
      setDuration(audio.duration)
      onDurationChange?.(audio.duration)
    }

    const handleLoadedMetadata = () => {
      setDuration(audio.duration)
      onDurationChange?.(audio.duration)
    }

    audio.addEventListener("play", handlePlay)
    audio.addEventListener("pause", handlePause)
    audio.addEventListener("timeupdate", handleTimeUpdate)
    audio.addEventListener("ended", handleEnded)
    audio.addEventListener("durationchange", handleDurationChange)
    audio.addEventListener("loadedmetadata", handleLoadedMetadata)

    return () => {
      audio.removeEventListener("play", handlePlay)
      audio.removeEventListener("pause", handlePause)
      audio.removeEventListener("timeupdate", handleTimeUpdate)
      audio.removeEventListener("ended", handleEnded)
      audio.removeEventListener("durationchange", handleDurationChange)
      audio.removeEventListener("loadedmetadata", handleLoadedMetadata)
    }
  }, [isScrubbing, onPlay, onPause, onTimeUpdate, onEnded, onDurationChange])

  // Playback controls
  const play = useCallback(() => {
    audioRef.current?.play()
  }, [])

  const pause = useCallback(() => {
    audioRef.current?.pause()
  }, [])

  const seekToTime = useCallback((time: number) => {
    if (audioRef.current) {
      audioRef.current.currentTime = time
      setCurrentTime(time)
    }
    scrubTimeRef.current = time
  }, [])

  const startScrubbing = useCallback(() => {
    setIsScrubbing(true)
    scrubTimeRef.current = currentTime
  }, [currentTime])

  const endScrubbing = useCallback(() => {
    setIsScrubbing(false)
    if (audioRef.current) {
      audioRef.current.currentTime = scrubTimeRef.current
      setCurrentTime(scrubTimeRef.current)
    }
  }, [])

  return {
    audioRef,
    isPlaying,
    currentTime,
    duration,
    segments,
    spokenSegments,
    unspokenSegments,
    currentWord,
    play,
    pause,
    seekToTime,
    startScrubbing,
    endScrubbing,
  }
}
