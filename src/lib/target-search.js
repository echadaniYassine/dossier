// Pure function: find the best image quality that keeps the output under a
// target size. It doesn't know about images or PDFs: you pass a `measure`
// function that returns the output size (bytes) for given settings.
// Tested in target-search.test.js with a fake `measure`.
//
// Strategy:
// 1. Try the best settings first (largest size, highest quality).
// 2. Otherwise, for each pixel size from largest to smallest: if even the
//    lowest allowed quality is too big, try a smaller pixel size; if it fits,
//    binary-search the highest quality that still fits.
// 3. If nothing fits at the smallest size and lowest quality, report it:
//    going further would make text unreadable, so we never do it silently.

export const DEFAULT_OPTIONS = {
  maxSides: [2400, 1800, 1400, 1100], // longest side in pixels, best first
  minQuality: 0.4, // below this, scanned text gets hard to read
  maxQuality: 0.9,
  steps: 5, // binary-search steps per size (precision ≈ 0.02)
};

export async function findBestSettings(measure, targetBytes, options = {}) {
  const { maxSides, minQuality, maxQuality, steps } = { ...DEFAULT_OPTIONS, ...options };

  const best = { maxSide: maxSides[0], quality: maxQuality };
  const bestBytes = await measure(best);
  if (bestBytes <= targetBytes) return { reached: true, ...best, bytes: bestBytes };

  let smallestBytes = bestBytes;

  for (const maxSide of maxSides) {
    const lowBytes = await measure({ maxSide, quality: minQuality });
    smallestBytes = Math.min(smallestBytes, lowBytes);
    if (lowBytes > targetBytes) continue;

    // lowBytes fits: search between minQuality (fits) and maxQuality (too big).
    let fit = { maxSide, quality: minQuality, bytes: lowBytes };
    let low = minQuality;
    let high = maxQuality;
    for (let i = 0; i < steps; i += 1) {
      const quality = Math.round(((low + high) / 2) * 100) / 100;
      const bytes = await measure({ maxSide, quality });
      if (bytes <= targetBytes) {
        fit = { maxSide, quality, bytes };
        low = quality;
      } else {
        high = quality;
      }
    }
    return { reached: true, ...fit };
  }

  return { reached: false, smallestBytes };
}