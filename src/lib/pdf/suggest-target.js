// When a target can't be reached, suggest the next size that will work:
// the first preset above what we managed, otherwise the next whole MB.
const PRESETS = [500_000, 1_000_000, 2_000_000, 5_000_000];

export function suggestTarget(smallestBytes) {
  const needed = smallestBytes * 1.1; // a little headroom
  return PRESETS.find((preset) => preset >= needed) ?? Math.ceil(needed / 1_000_000) * 1_000_000;
}