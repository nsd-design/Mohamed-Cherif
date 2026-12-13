import { NativeModule, requireNativeModule } from 'expo-modules-core';

import type { McPlayerEvents, OptionsChargement } from './McPlayer.types';

declare class McPlayerModule extends NativeModule<McPlayerEvents> {
  /** Clé AES-128 (base64, 16 octets) gardée en mémoire native uniquement, jamais écrite. */
  fournirCle(prayerId: string, keyId: string, cleBase64: string): void;
  effacerCles(): void;
  charger(options: OptionsChargement): Promise<void>;
  lire(): Promise<void>;
  pause(): Promise<void>;
  allerA(positionSec: number): Promise<void>;
  sauter(deltaSec: number): Promise<void>;
  definirVitesse(vitesse: number): Promise<void>;
  arreter(): Promise<void>;
}

export default requireNativeModule<McPlayerModule>('McPlayer');
