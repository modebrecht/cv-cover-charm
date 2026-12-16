/** Remove only the measured surplus between the three native section groups.
 * A little quantisation keeps the values conservative when Word and Writer
 * round column table edges differently. Units are twips. */
export function planLedgerTailGapReduction(
  authored: readonly [number, number, number],
  native: readonly [number, number, number],
): readonly [number, number] | undefined {
  if (![...authored, ...native].every(Number.isFinite)) return;
  const steps = (x: typeof authored) => [x[1] - x[0], x[2] - x[1]] as const;
  const a = steps(authored), b = steps(native);
  if (a.some(step => step < 610 || step > 1070)) return;
  const [first, second] = [b[0] - a[0], b[1] - a[1]];
  if (first < 28 || first > 65 || second < 34 || second > 68) return;
  return [Math.floor(first / 4) * 4, Math.floor(second / 4) * 4];
}
