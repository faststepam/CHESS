import { useCallback } from 'react';
import * as Haptics from 'expo-haptics';

export function useUiSound() {
  const playHover = useCallback(() => {
    Haptics.selectionAsync().catch(() => {});
  }, []);

  const playClick = useCallback(() => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
  }, []);

  const playSuccess = useCallback(() => {
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
  }, []);

  const playAlert = useCallback(() => {
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning).catch(() => {});
  }, []);

  const playMove = useCallback(() => {
    Haptics.selectionAsync().catch(() => {});
  }, []);

  const playError = useCallback(() => {
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error).catch(() => {});
  }, []);

  const playReward = useCallback(() => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium).catch(() => {});
    setTimeout(() => {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
    }, 120);
  }, []);

  return {
    playAlert,
    playClick,
    playError,
    playHover,
    playMove,
    playReward,
    playSuccess,
  };
}
