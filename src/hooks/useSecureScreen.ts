import { useEffect } from 'react';
import * as ScreenCapture from 'expo-screen-capture';

/**
 * Bloque la capture d'écran tant que l'écran est monté
 * (FLAG_SECURE Android / masquage iOS) — CLAUDE.md §8.
 * À utiliser sur les écrans sensibles : Lecture, OTP.
 */
export function useSecureScreen(): void {
  useEffect(() => {
    let released = false;
    ScreenCapture.preventScreenCaptureAsync().catch(() => {});
    return () => {
      if (!released) {
        released = true;
        ScreenCapture.allowScreenCaptureAsync().catch(() => {});
      }
    };
  }, []);
}
