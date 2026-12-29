export function run(x) {
  if (x === null || typeof x !== 'object' || Array.isArray(x)) return 'block';
  const has = (o, k) => Object.prototype.hasOwnProperty.call(o, k);
  if (!has(x, 'revision') || !has(x, 'submitted') || !has(x, 'checks')) return 'block';

  const revision = x.revision;
  const submitted = x.submitted;
  const checks = x.checks;

  if (typeof revision !== 'string' || typeof submitted !== 'string') return 'block';
  if (revision.trim().length === 0 || submitted.trim().length === 0) return 'block';
  if (revision !== submitted) return 'block';
  if (checks === null || typeof checks !== 'object' || Array.isArray(checks)) return 'block';

  const keys = ['solution', 'alternative', 'partial', 'wrong', 'blank'];
  for (const key of keys) {
    if (!has(checks, key)) return 'block';
  }

  const expected = [2, 2, 1, 0, 0];
  let hasNull = false;
  for (let i = 0; i < keys.length; i++) {
    const v = checks[keys[i]];
    if (v === null) {
      hasNull = true;
      continue;
    }
    if (typeof v !== 'number' || !Number.isFinite(v)) return 'block';
    if (v !== expected[i]) return 'block';
  }

  return hasNull ? 'manual' : 'pass';
}
