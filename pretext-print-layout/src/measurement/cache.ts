import { prepare, prepareWithSegments, type PreparedText, type PreparedTextWithSegments } from '@chenglou/pretext';

/**
 * Cache for prepared text handles.
 * Keyed by a composite of (phase, fontString, textHash).
 */

type CacheKey = string;

const handleCache = new Map<CacheKey, PreparedText | PreparedTextWithSegments>();

function hashText(text: string): string {
  // Simple hash — good enough for cache keys in a single-page app
  let hash = 0;
  for (let i = 0; i < text.length; i++) {
    const char = text.charCodeAt(i);
    hash = ((hash << 5) - hash + char) | 0;
  }
  return hash.toString(36);
}

export function getOrCreatePrepared(text: string, font: string): PreparedText {
  const key = `p::${font}::${hashText(text)}`;
  let prepared = handleCache.get(key);
  if (!prepared) {
    prepared = prepare(text, font);
    handleCache.set(key, prepared);
  }
  return prepared as PreparedText;
}

export function getOrCreatePreparedWithSegments(
  text: string,
  font: string,
  options?: { whiteSpace?: 'normal' | 'pre-wrap'; wordBreak?: 'normal' | 'keep-all' }
): PreparedTextWithSegments {
  const optsKey = options ? `::ws=${options.whiteSpace ?? 'n'}::wb=${options.wordBreak ?? 'n'}` : '';
  const key = `s::${font}::${hashText(text)}${optsKey}`;
  let prepared = handleCache.get(key);
  if (!prepared) {
    prepared = prepareWithSegments(text, font, options);
    handleCache.set(key, prepared);
  }
  return prepared as PreparedTextWithSegments;
}

export function clearMeasurementCache(): void {
  handleCache.clear();
}

export function cacheSize(): number {
  return handleCache.size;
}
