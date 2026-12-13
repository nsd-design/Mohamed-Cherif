import type { Preche, PrecheDetail } from '@/types';
import type { CatalogDetail, CatalogItem } from '@/types/api';

/** `2026-07-18` → Date locale (jour civil, sans décalage de fuseau). */
export function dateDuJour(iso: string | null): Date | null {
  if (!iso) return null;
  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(iso);
  if (!m) return null;
  return new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]));
}

/** URL de pochette acceptée uniquement en http(s) ; sinon repli sur la photo de marque. */
function urlPochette(url: string | null): string | null {
  return url && /^https?:\/\//i.test(url) ? url : null;
}

export function versPreche(item: CatalogItem): Preche {
  return {
    id: item.id,
    titre: item.title,
    theme: item.theme,
    date: dateDuJour(item.recordedOn),
    dureeSec: Math.max(0, Math.round(item.durationSec ?? 0)),
    acces: item.access,
    favori: item.favorite,
    autorise: item.entitled,
    couvertureUrl: urlPochette(item.coverUrl),
    positionSec: 0,
  };
}

export function versPrecheDetail(d: CatalogDetail): PrecheDetail {
  return {
    ...versPreche(d),
    positionSec: Math.max(0, Math.round(d.positionSec ?? 0)),
    description: d.description,
    langue: d.language,
  };
}
