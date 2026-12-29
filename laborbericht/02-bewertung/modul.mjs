export function run(x) {
  if (x === null || typeof x !== 'object' || Array.isArray(x)) return 'block';
  const has = (o, k) => Object.prototype.hasOwnProperty.call(o, k);
  if (!has(x, 'revision') || !has(x, 'submitted') || !has(x, 'checks')) return 'block';

  const revision = x.revision;
  const submitted = x.submitted;
  const checks = x.checks;

  if (revision === null || submitted === null || checks === null) return 'manual';
  if (typeof revision !== 'string' || typeof submitted !== 'string') return 'block';
  if (revision.trim().length === 0 || submitted.trim().length === 0) return 'block';
  if (revision !== submitted) return 'block';
  if (typeof checks !== 'object' || Array.isArray(checks)) return 'block';

  const needed = ['solution', 'alternative', 'partial', 'wrong', 'blank'];
  for (const key of needed) {
    if (!has(checks, key)) return 'block';
  }

  const values = [checks.solution, checks.alternative, checks.partial, checks.wrong, checks.blank];
  if (values.some(v => v === null)) return 'manual';
  if (values.some(v => typeof v !== 'number' || !Number.isFinite(v))) return 'block';

  const expected = [2, 2, 1, 0, 0];
  for (let i = 0; i < expected.length; i++) {
    if (values[i] !== expected[i]) return 'block';
  }

  return 'pass';
}
