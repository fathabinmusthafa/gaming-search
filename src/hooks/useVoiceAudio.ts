import { useCallback, useEffect, useRef, useState } from 'react';

export type AudioSourceMode = 'voice-demo' | 'mic' | 'arcade-combat' | 'idle';

interface SpeechRecognitionAlternativeLike {
  transcript: string;
}

interface SpeechRecognitionResultLike {
  isFinal: boolean;
  length: number;
  0: SpeechRecognitionAlternativeLike;
}

interface SpeechRecognitionEventLike {
  resultIndex: number;
  results: ArrayLike<SpeechRecognitionResultLike>;
}

interface SpeechRecognitionLike {
  continuous: boolean;
  interimResults: boolean;
  lang: string;
  onresult: ((event: SpeechRecognitionEventLike) => void) | null;
  onerror: ((event: { error: string }) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
}

declare global {
  interface Window {
    SpeechRecognition?: new () => SpeechRecognitionLike;
    webkitSpeechRecognition?: new () => SpeechRecognitionLike;
  }
}

interface UseVoiceAudioOptions {
  onTranscript?: (text: string, isFinal: boolean) => void;
}

export function useVoiceAudio({ onTranscript }: UseVoiceAudioOptions = {}) {
  const [sourceMode, setSourceMode] = useState<AudioSourceMode>('idle');
  const [isListening, setIsListening] = useState<boolean>(false);
  const [micError, setMicError] = useState<string | null>(null);
  const [micSupported] = useState<boolean>(
    () => typeof navigator !== 'undefined' && Boolean(navigator.mediaDevices?.getUserMedia)
  );
  const [speechSupported] = useState<boolean>(
    () =>
      typeof window !== 'undefined' &&
      Boolean(window.SpeechRecognition || window.webkitSpeechRecognition)
  );

  const audioCtxRef = useRef<AudioContext | null>(null);
  const analyserRef = useRef<AnalyserNode | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const micDataRef = useRef<Uint8Array<ArrayBuffer> | null>(null);
  const recognitionRef = useRef<SpeechRecognitionLike | null>(null);
  const smoothedBinsRef = useRef<Float32Array>(new Float32Array(64));
  const onTranscriptRef = useRef(onTranscript);
  onTranscriptRef.current = onTranscript;

  const stopMicResources = useCallback(() => {
    if (recognitionRef.current) {
      try {
        recognitionRef.current.onresult = null;
        recognitionRef.current.onerror = null;
        recognitionRef.current.onend = null;
        recognitionRef.current.stop();
      } catch {
        // Ignore stop errors if recognition already ended
      }
      recognitionRef.current = null;
    }

    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }

    if (audioCtxRef.current && audioCtxRef.current.state !== 'closed') {
      audioCtxRef.current.close().catch(() => {});
      audioCtxRef.current = null;
    }

    analyserRef.current = null;
    micDataRef.current = null;
  }, []);

  const startLiveMic = useCallback(async () => {
    setMicError(null);
    stopMicResources();

    if (!navigator.mediaDevices?.getUserMedia) {
      setMicError('Microphone access is unavailable in this browser. Using voice simulation.');
      setSourceMode('voice-demo');
      setIsListening(true);
      return false;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: {
          echoCancellation: true,
          noiseSuppression: true,
          autoGainControl: true,
        },
      });
      streamRef.current = stream;

      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      const ctx = new AudioCtx();
      audioCtxRef.current = ctx;

      const source = ctx.createMediaStreamSource(stream);
      const analyser = ctx.createAnalyser();
      analyser.fftSize = 256;
      analyser.smoothingTimeConstant = 0.76;
      source.connect(analyser);

      analyserRef.current = analyser;
      micDataRef.current = new Uint8Array(new ArrayBuffer(analyser.frequencyBinCount));

      // Attach browser SpeechRecognition if available for live voice-to-search transcription
      const RecognitionCtor = window.SpeechRecognition || window.webkitSpeechRecognition;
      if (RecognitionCtor) {
        const recognition = new RecognitionCtor();
        recognition.continuous = true;
        recognition.interimResults = true;
        recognition.lang = 'en-US';
        recognition.onresult = (event) => {
          let combined = '';
          let hasFinal = false;
          for (let i = 0; i < event.results.length; i++) {
            const result = event.results[i];
            combined += result[0]?.transcript ?? '';
            if (result.isFinal) hasFinal = true;
          }
          const clean = combined.trim();
          if (clean && onTranscriptRef.current) {
            onTranscriptRef.current(clean, hasFinal);
          }
        };
        recognition.onerror = () => {
          // SpeechRecognition may fail in some sandboxed iframes even when audio stream succeeds;
          // keep Web Audio waveform running without blocking.
        };
        try {
          recognition.start();
          recognitionRef.current = recognition;
        } catch {
          // Ignore if blocked
        }
      }

      setSourceMode('mic');
      setIsListening(true);
      return true;
    } catch (err) {
      const message =
        err instanceof Error && err.name === 'NotAllowedError'
          ? 'Microphone permission was denied. Switched to voice simulation.'
          : 'Could not access microphone. Switched to voice simulation.';
      setMicError(message);
      setSourceMode('voice-demo');
      setIsListening(true);
      return false;
    }
  }, [stopMicResources]);

  const selectMode = useCallback(
    async (mode: AudioSourceMode) => {
      setMicError(null);
      if (mode === 'mic') {
        await startLiveMic();
        return;
      }
      stopMicResources();
      setSourceMode(mode);
      setIsListening(mode !== 'idle');
    },
    [startLiveMic, stopMicResources]
  );

  const toggleListening = useCallback(async () => {
    if (isListening) {
      stopMicResources();
      setMicError(null);
      setIsListening(false);
      setSourceMode('idle');
      return;
    }
    await startLiveMic();
  }, [isListening, startLiveMic, stopMicResources]);

  useEffect(() => {
    return () => {
      stopMicResources();
    };
  }, [stopMicResources]);

  /**
   * Populates a 64-band normalized [0..1] spectrum array for the waveform canvas.
   * Zero allocations inside animation loop.
   */
  const sampleSpectrum = useCallback(
    (out: Float32Array, timeSec: number) => {
      const len = out.length;
      const smoothed = smoothedBinsRef.current;

      if (!isListening || sourceMode === 'idle') {
        for (let i = 0; i < len; i++) {
          const idleFloor = 0.03 + 0.02 * Math.sin(timeSec * 1.4 + i * 0.25);
          smoothed[i] += (idleFloor - smoothed[i]) * 0.14;
          out[i] = smoothed[i];
        }
        return;
      }

      if (sourceMode === 'mic' && analyserRef.current && micDataRef.current) {
        analyserRef.current.getByteFrequencyData(micDataRef.current);
        const raw = micDataRef.current;
        const usableBins = Math.min(raw.length, 72);
        for (let i = 0; i < len; i++) {
          const idx = Math.floor((i / len) * usableBins);
          const v = raw[idx] / 255;
          // Boost vocal presence slightly for crisp visual feedback
          const boosted = Math.min(1, Math.pow(v, 0.82) * 1.25);
          smoothed[i] += (boosted - smoothed[i]) * 0.35;
          out[i] = smoothed[i];
        }
        return;
      }

      if (sourceMode === 'arcade-combat') {
        // Tactical arena bass pulse + sharp combat burst transients
        const pulse = Math.pow(0.5 + 0.5 * Math.sin(timeSec * 3.6), 2.4);
        const burst = Math.pow(
          Math.max(0, Math.sin(timeSec * 14.2) * Math.cos(timeSec * 8.7)),
          3.2
        );

        for (let i = 0; i < len; i++) {
          const u = i / (len - 1);
          const lowSub = Math.exp(-Math.pow((u - 0.18) / 0.24, 2));
          const midImpact = Math.exp(-Math.pow((u - 0.5) / 0.28, 2));
          const highTracer = Math.exp(-Math.pow((u - 0.84) / 0.2, 2));
          const shimmer = 0.5 + 0.5 * Math.sin(timeSec * 9.5 + i * 0.65);

          const target = Math.min(
            1,
            0.16 +
              (0.32 + 0.52 * pulse) * lowSub +
              (0.28 + 0.5 * burst) * midImpact * (0.65 + 0.35 * shimmer) +
              (0.22 + 0.58 * burst * shimmer) * highTracer
          );
          smoothed[i] += (target - smoothed[i]) * 0.32;
          out[i] = smoothed[i];
        }
        return;
      }

      // Default: 'voice-demo' — realistic speech cadence with syllable envelopes and vocal transients
      const phrasePulse =
        0.52 +
        0.28 * Math.sin(timeSec * 2.35) +
        0.2 * Math.sin(timeSec * 5.1 + 0.8);
      const syllableBurst = Math.pow(
        Math.max(0, Math.sin(timeSec * 7.4 + Math.sin(timeSec * 2.1) * 1.6)),
        1.6
      );
      const transientSpike = Math.pow(
        Math.max(0, Math.sin(timeSec * 3.2 + 0.4) * Math.sin(timeSec * 6.9)),
        3.0
      );

      for (let i = 0; i < len; i++) {
        const u = i / (len - 1);
        const formantA = Math.sin(timeSec * 6.3 + u * 9.5) * 0.5 + 0.5;
        const formantB = Math.cos(timeSec * 9.1 - u * 13.0) * 0.5 + 0.5;
        const centerFocus = Math.exp(-Math.pow((u - 0.5) / 0.32, 2));
        const wingShimmer =
          0.35 * Math.exp(-Math.pow((u - 0.22) / 0.16, 2)) +
          0.35 * Math.exp(-Math.pow((u - 0.78) / 0.16, 2));

        const target = Math.min(
          1,
          0.08 +
            (0.28 * phrasePulse + 0.46 * syllableBurst * formantA + 0.42 * transientSpike) *
              centerFocus +
            (0.35 * formantB * phrasePulse) * wingShimmer
        );
        smoothed[i] += (target - smoothed[i]) * 0.28;
        out[i] = smoothed[i];
      }
    },
    [isListening, sourceMode]
  );

  return {
    sourceMode,
    isListening,
    micError,
    micSupported,
    speechSupported,
    selectMode,
    startLiveMic,
    toggleListening,
    sampleSpectrum,
  };
}
