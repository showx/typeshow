const dictionaries = {
  pinyin: new URL('./data/pinyin.tsv', import.meta.url),
  wubi: new URL('./data/wubi86.tsv', import.meta.url),
};
const loaded = new Map();

// Only load a dictionary when its input mode is used. Concurrent callers share the download.
export function loadEngine(mode) {
  if (!Object.hasOwn(dictionaries, mode)) throw new RangeError(`Unknown input mode: ${mode}`);
  if (!loaded.has(mode)) {
    const pending = fetch(dictionaries[mode]).then(async response => {
      if (!response.ok) throw new Error(`词库加载失败（HTTP ${response.status}）`);
      return createEngine(mode, await response.text());
    }).catch(error => {
      loaded.delete(mode);
      throw error;
    });
    loaded.set(mode, pending);
  }
  return loaded.get(mode);
}

function parseInput(mode, input) {
  if (typeof input !== 'string' || input.length > 128) return null;
  let value = input.normalize('NFKC').toLowerCase();
  if (mode === 'wubi') return /^[a-z]{1,4}$/.test(value) ? { key: value, breaks: [] } : null;
  value = value.replace(/u:/g, 'v').normalize('NFD').replace(/u\u0308/g, 'v')
    .replace(/[\u0300\u0301\u0304\u030c]/g, '').replace(/[’\s]+/g, "'");
  if (!/^[a-z]+(?:'[a-z]+)*'?$/.test(value)) return null;
  const breaks = [];
  let key = '';
  for (const char of value) {
    if (char === "'") breaks.push(key.length);
    else key += char;
  }
  return { key, breaks };
}

// Apostrophes constrain only the syllable boundaries the user explicitly supplied.
function respectsBreaks(entry, breaks, start = 0) {
  return breaks.every(point => {
    const offset = point - start;
    return offset <= 0 || offset >= entry.key.length || entry.breaks.includes(offset);
  });
}

function lowerBound(entries, key) {
  let low = 0;
  let high = entries.length;
  while (low < high) {
    const mid = (low + high) >>> 1;
    if (entries[mid].key < key) low = mid + 1;
    else high = mid;
  }
  return low;
}

function readEntries(tsv) {
  const entries = [];
  for (const line of tsv.trim().split(/\r?\n/)) {
    const [text, code, weight] = line.split('\t');
    if (!text || !code) continue;
    const syllables = code.split(' ');
    const breaks = [];
    let offset = 0;
    for (let i = 0; i < syllables.length - 1; i++) {
      offset += syllables[i].length;
      breaks.push(offset);
    }
    entries.push({ text, code, key: syllables.join(''), weight: Number(weight) || 0, breaks });
  }
  entries.sort((a, b) => a.key < b.key ? -1 : a.key > b.key ? 1 : b.weight - a.weight);
  return entries;
}

// Join dictionary words when the entire Pinyin composition is longer than a known phrase.
function compose(key, breaks, entries, maxLength) {
  const best = new Array(key.length + 1);
  best[0] = { score: 0 };
  for (let start = 0; start < key.length; start++) {
    if (!best[start]) continue;
    for (let end = start + 1; end <= Math.min(key.length, start + maxLength); end++) {
      const part = key.slice(start, end);
      const index = lowerBound(entries, part);
      if (!entries[index]?.key.startsWith(part)) break;
      let i = index;
      while (entries[i]?.key === part && !respectsBreaks(entries[i], breaks, start)) i++;
      const entry = entries[i];
      if (entry?.key !== part) continue;
      // A word prior favors an attested phrase over unrelated individual characters.
      const score = best[start].score + Math.log((entry.weight + 1) / 100000000);
      if (!best[end] || score > best[end].score) best[end] = { score, start, entry };
    }
  }
  if (!best[key.length]) return null;
  const words = [];
  for (let pos = key.length; pos; pos = best[pos].start) words.push(best[pos].entry);
  words.reverse();
  return { text: words.map(row => row.text).join(''), code: words.map(row => row.code).join(' ') };
}

export function createEngine(mode, tsv) {
  if (!Object.hasOwn(dictionaries, mode)) throw new RangeError(`Unknown input mode: ${mode}`);
  const entries = readEntries(tsv);
  const initials = new Map();
  let maxLength = 0;
  for (const entry of entries) {
    maxLength = Math.max(maxLength, entry.key.length);
    if (mode !== 'pinyin' || !entry.breaks.length) continue;
    const abbreviation = entry.code.split(' ').map(syllable => syllable[0]).join('');
    if (!initials.has(abbreviation)) initials.set(abbreviation, []);
    initials.get(abbreviation).push(entry);
  }
  for (const words of initials.values()) words.sort((a, b) => b.weight - a.weight);

  function lookup(input, limit = 30) {
    const query = parseInput(mode, input);
    if (!query || !Number.isSafeInteger(limit) || limit <= 0) return [];
    const { key, breaks } = query;
    const found = [];
    const chosen = new Set();
    function add(entry) {
      if (entry && found.length < limit && !chosen.has(entry.text)) {
        chosen.add(entry.text);
        found.push({ text: entry.text, code: entry.code });
      }
    }
    let pos = lowerBound(entries, key);
    for (; entries[pos]?.key === key; pos++) {
      if (respectsBreaks(entries[pos], breaks)) add(entries[pos]);
      if (found.length === limit) return found;
    }
    if (!found.length && mode === 'pinyin' && key.length >= 3) {
      add(compose(key, breaks, entries, maxLength));
    }
    const completions = [];
    for (; entries[pos]?.key.startsWith(key); pos++) {
      if (respectsBreaks(entries[pos], breaks)) completions.push(entries[pos]);
    }
    completions.sort((a, b) => b.weight - a.weight);
    for (const entry of completions) {
      add(entry);
      if (found.length === limit) return found;
    }
    if (!breaks.length) {
      for (const entry of initials.get(key) || []) {
        add(entry);
        if (found.length === limit) break;
      }
    }
    return found;
  }
  return { lookup };
}
