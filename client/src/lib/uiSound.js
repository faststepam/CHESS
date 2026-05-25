import { useCallback, useEffect, useRef } from 'react';

function createContextState() {
  const AudioContextClass = window.AudioContext || window.webkitAudioContext;

  if (!AudioContextClass) {
    return null;
  }

  return new AudioContextClass();
}

export function useUiSound() {
  const audioContextRef = useRef(null);

  useEffect(() => {
    return () => {
      audioContextRef.current?.close?.();
    };
  }, []);

  const ensureContext = useCallback(async () => {
    if (typeof window === 'undefined') {
      return null;
    }

    if (!audioContextRef.current) {
      audioContextRef.current = createContextState();
    }

    if (!audioContextRef.current) {
      return null;
    }

    if (audioContextRef.current.state === 'suspended') {
      await audioContextRef.current.resume();
    }

    return audioContextRef.current;
  }, []);

  const playTone = useCallback(
    async ({ frequency, duration = 0.08, type = 'sine', gain = 0.03, glide = 0 }) => {
      const context = await ensureContext();

      if (!context) {
        return;
      }

      const oscillator = context.createOscillator();
      const gainNode = context.createGain();
      const now = context.currentTime;

      oscillator.type = type;
      oscillator.frequency.setValueAtTime(frequency, now);

      if (glide) {
        oscillator.frequency.linearRampToValueAtTime(frequency + glide, now + duration);
      }

      gainNode.gain.setValueAtTime(0.0001, now);
      gainNode.gain.exponentialRampToValueAtTime(gain, now + 0.01);
      gainNode.gain.exponentialRampToValueAtTime(0.0001, now + duration);

      oscillator.connect(gainNode);
      gainNode.connect(context.destination);

      oscillator.start(now);
      oscillator.stop(now + duration + 0.02);
    },
    [ensureContext]
  );

  const playHover = useCallback(() => {
    playTone({ frequency: 580, duration: 0.05, type: 'triangle', gain: 0.018, glide: 48 });
  }, [playTone]);

  const playClick = useCallback(() => {
    playTone({ frequency: 320, duration: 0.09, type: 'square', gain: 0.025, glide: 120 });
  }, [playTone]);

  const playSuccess = useCallback(() => {
    playTone({ frequency: 440, duration: 0.12, type: 'triangle', gain: 0.026, glide: 160 });
    window.setTimeout(() => {
      playTone({ frequency: 660, duration: 0.12, type: 'triangle', gain: 0.024, glide: 90 });
    }, 70);
  }, [playTone]);

  const playAlert = useCallback(() => {
    playTone({ frequency: 240, duration: 0.16, type: 'sawtooth', gain: 0.02, glide: -80 });
  }, [playTone]);

  const playMove = useCallback(() => {
    playTone({ frequency: 390, duration: 0.08, type: 'triangle', gain: 0.024, glide: 70 });
  }, [playTone]);

  const playError = useCallback(() => {
    playTone({ frequency: 210, duration: 0.12, type: 'square', gain: 0.02, glide: -50 });
    window.setTimeout(() => {
      playTone({ frequency: 176, duration: 0.12, type: 'sawtooth', gain: 0.018, glide: -20 });
    }, 55);
  }, [playTone]);

  const playReward = useCallback(() => {
    playTone({ frequency: 523, duration: 0.09, type: 'triangle', gain: 0.026, glide: 100 });
    window.setTimeout(() => {
      playTone({ frequency: 659, duration: 0.11, type: 'triangle', gain: 0.026, glide: 120 });
    }, 75);
    window.setTimeout(() => {
      playTone({ frequency: 784, duration: 0.12, type: 'triangle', gain: 0.024, glide: 80 });
    }, 150);
  }, [playTone]);

  return {
    playAlert,
    playClick,
    playError,
    playHover,
    playMove,
    playReward,
    playSuccess
  };
}