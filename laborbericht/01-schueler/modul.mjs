export function run(x) {
  if (x === null || typeof x !== 'object' || Array.isArray(x)) return null;

  const banned = new Set([
    'solution','answer','alternative','partial','wrong','rubric','checks','score','correct','expected','teacher','points','exampleid','sceneid','__proto__','constructor','prototype'
  ]);

  const isObj = (v) => v !== null && typeof v === 'object';

  const clean = (v) => {
    if (Array.isArray(v)) return v.map(clean);
    if (isObj(v)) {
      const out = {};
      for (const k of Object.keys(v)) {
        if (banned.has(k.toLowerCase())) continue;
        out[k] = clean(v[k]);
      }
      return out;
    }
    return v;
  };

  if (typeof x.id !== 'string' || x.id.trim() === '') return null;
  if (!Number.isInteger(x.seed) || x.seed < 0) return null;
  if (typeof x.revision !== 'string' || x.revision.trim() === '') return null;
  if (typeof x.prompt !== 'string' || x.prompt.trim() === '') return null;
  if (!isObj(x.data) || Array.isArray(x.data)) return null;

  return {
    id: x.id,
    seed: x.seed,
    revision: x.revision,
    prompt: x.prompt,
    data: clean(x.data)
  };
}
