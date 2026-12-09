'use strict';

const OcrMemory = (() => {
  const size = 24;
  const glyphs = Array.from('.,!?…:;–-„“”‚‘’()«»');
  const issues = {
    faint: 'Blasse Schrift',
    margin: 'Randnachtrag',
    strike: 'Streichung',
    correction: 'Korrekturzeichen',
    gap: 'Ausgelassene Zeile',
    order: 'Lesereihenfolge',
    umlaut: 'Umlaut oder i-Punkt',
    spacing: 'Wortgrenze oder Trennstrich',
    direction: 'Schiefe oder gedrehte Vorlage',
    punctuation: 'Satzzeichen'
  };

  function box(first, second) {
    const x = Math.min(first.x, second.x);
    const y = Math.min(first.y, second.y);
    const width = Math.abs(first.x - second.x);
    const height = Math.abs(first.y - second.y);
    if (![x, y, width, height].every(Number.isFinite) || x < 0 || y < 0 ||
        width <= 0 || height <= 0 || x + width > 1 || y + height > 1) return null;
    return { x, y, width, height };
  }

  function crop(image, area) {
    const { naturalWidth, naturalHeight } = image;
    const source = document.createElement('canvas');
    const scale = Math.min(1, 120 / Math.max(area.width * naturalWidth, area.height * naturalHeight));
    source.width = Math.max(1, Math.round(area.width * naturalWidth * scale));
    source.height = Math.max(1, Math.round(area.height * naturalHeight * scale));
    const context = source.getContext('2d', { willReadFrequently: true });
    context.drawImage(image, area.x * naturalWidth, area.y * naturalHeight,
      area.width * naturalWidth, area.height * naturalHeight, 0, 0, source.width, source.height);
    return source;
  }

  function fingerprint(source) {
    const context = source.getContext('2d', { willReadFrequently: true });
    const rgba = context.getImageData(0, 0, source.width, source.height).data;
    const darkness = [];
    for (let i = 0; i < rgba.length; i += 4) {
      darkness.push(255 - (rgba[i] * 0.299 + rgba[i + 1] * 0.587 + rgba[i + 2] * 0.114));
    }
    const sorted = [...darkness].sort((a, b) => a - b);
    const background = sorted[Math.floor(sorted.length * 0.25)];
    const dense = sorted[Math.floor(sorted.length * 0.98)];
    if (dense - background < 12) return null;
    const threshold = background + (dense - background) * 0.42;
    const left = [], top = [];
    darkness.forEach((value, index) => {
      if (value >= threshold) {
        left.push(index % source.width);
        top.push(Math.floor(index / source.width));
      }
    });
    if (left.length < 2) return null;
    const x = Math.min(...left), y = Math.min(...top);
    const width = Math.max(...left) - x + 1, height = Math.max(...top) - y + 1;
    const fit = (size - 4) / Math.max(width, height);
    const pixels = Array(size * size).fill('0');
    for (let row = 0; row < size; row++) {
      for (let col = 0; col < size; col++) {
        const inputX = Math.floor((col - (size - width * fit) / 2) / fit);
        const inputY = Math.floor((row - (size - height * fit) / 2) / fit);
        if (inputX >= 0 && inputX < width && inputY >= 0 && inputY < height &&
            darkness[(y + inputY) * source.width + x + inputX] >= threshold) pixels[row * size + col] = '1';
      }
    }
    return pixels.join('');
  }

  function match(shape, examples, pageHash) {
    if (!shape) return null;
    const byGlyph = new Map();
    for (const sample of examples) {
      if (sample.pageHash === pageHash || !glyphs.includes(sample.glyph) ||
          sample.shape?.length !== shape.length) continue;
      const kinds = byGlyph.get(sample.glyph) ?? new Map();
      const different = Array.from(shape).reduce((sum, bit, i) => sum + (bit !== sample.shape[i]), 0);
      const ink = Array.from(shape).reduce((sum, bit, i) => sum + (bit === '1' || sample.shape[i] === '1'), 0);
      if (!ink) continue;
      const distance = different / ink;
      kinds.set(sample.pageHash, Math.min(kinds.get(sample.pageHash) ?? 1, distance));
      byGlyph.set(sample.glyph, kinds);
    }
    const ranked = [...byGlyph].map(([glyph, pages]) =>
      ({ glyph, distances: [...pages.values()].sort((a, b) => a - b) }));
    ranked.sort((a, b) => a.distances[0] - b.distances[0]);
    const [best, alternative] = ranked;
    if (!best || !alternative || best.distances.length < 2 || best.distances[1] > 0.32 ||
        alternative.distances[0] - best.distances[1] < 0.16) return null;
    return best.glyph;
  }

  function hints(examples) {
    const byIssue = new Map();
    for (const sample of examples) {
      if (!Object.hasOwn(issues, sample.issue)) continue;
      const pages = byIssue.get(sample.issue) ?? new Set();
      pages.add(sample.pageHash);
      byIssue.set(sample.issue, pages);
    }
    return [...byIssue].filter(([, pages]) => pages.size >= 2)
      .sort((a, b) => b[1].size - a[1].size)
      .map(([issue, pages]) => ({label: issues[issue], pages: pages.size}));
  }

  function align(azure, google) {
    const lines = [...azure.map(line => ({ azure: line, google: null }))];
    for (const line of google) {
      let best = null, similarity = 0;
      for (const row of lines) {
        if (row.google || !row.azure?.box || !line.box) continue;
        const a = row.azure.box, b = line.box;
        const w = Math.max(0, Math.min(a.x + a.width, b.x + b.width) - Math.max(a.x, b.x));
        const h = Math.max(0, Math.min(a.y + a.height, b.y + b.height) - Math.max(a.y, b.y));
        const overlap = w * h / Math.max(a.width * a.height, b.width * b.height);
        if (overlap > similarity) { best = row; similarity = overlap; }
      }
      if (best && similarity >= 0.35) best.google = line;
      else lines.push({ azure: null, google: line });
    }
    const bounds = row => row.azure?.box ?? row.google?.box;
    return lines.sort((first, second) =>
      (bounds(first)?.y ?? 2) - (bounds(second)?.y ?? 2) ||
      (bounds(first)?.x ?? 2) - (bounds(second)?.x ?? 2));
  }

  return { glyphs, issues, box, crop, fingerprint, match, hints, align };
})();
if (typeof module !== 'undefined') module.exports = OcrMemory;
