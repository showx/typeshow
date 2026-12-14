const encoder = new TextEncoder();
const decoder = new TextDecoder();
const skinIDs = ['bamboo', 'dusk', 'peach', 'ink'];

export function makeReplyDictionary(replies) {
  const lines = replies.map(({ text, code }) => {
    if (typeof text !== 'string' || !text.trim() || !/^[a-z]{1,20}$/.test(code)) {
      throw new Error('短语需要有正文和 1 到 20 位小写字母的简码。');
    }
    return text.replace(/[\t\r\n]+/g, ' ') + '\t' + code;
  });
  // librime needs at least one entry to compile a dictionary. Digits are outside
  // the reply alphabet in all three schemas, so this row cannot be selected.
  if (!lines.length) lines.push('暂无快速回复\t0');
  return [
    '# encoding: utf-8', '---', 'name: typeshow_replies',
    `version: "${Date.now()}"`, 'sort: original', 'use_preset_vocabulary: false',
    '...', '# no comment', ...lines, '',
  ].join('\n');
}

export async function makeInstallPackage({ skin, replies }, { signal } = {}) {
  if (signal?.aborted) throw signal.reason;
  if (!skinIDs.includes(skin)) throw new Error('请选择已有的皮肤。');
  const request = { skin, dictionary: makeReplyDictionary(replies) };
  let worker;
  if (typeof Worker === 'function') {
    try {
      worker = new Worker(new URL('./package-worker.js', import.meta.url), { type: 'module' });
    } catch { /* Some embedded browsers disable workers. */ }
  }
  if (!worker) return buildArchive(request, signal);

  let cancel;
  try {
    const file = await new Promise((resolve, reject) => {
      cancel = () => reject(signal.reason);
      signal?.addEventListener('abort', cancel, { once: true });
      worker.onmessage = ({ data }) => data.error ? reject(new Error(data.error)) : resolve(data.file);
      worker.onmessageerror = () => resolve(null);
      // Older browsers can fail to load a module worker asynchronously.
      worker.onerror = event => { event.preventDefault(); resolve(null); };
      worker.postMessage(request);
    });
    return file ?? buildArchive(request, signal);
  } finally {
    signal?.removeEventListener('abort', cancel);
    worker.terminate();
  }
}

// Shared by the worker and the fallback. Exporting a reply dictionary alone needs no ZIP code.
export async function buildArchive({ skin, dictionary }, signal) {
  const [{ unzipSync, zipSync }, response] = await Promise.all([
    import('./vendor/fflate.js'),
    fetch(new URL('./typeshow-rime.zip', import.meta.url), { signal }),
  ]);
  if (!response.ok) throw new Error('方案包读取失败，请重试。');
  const files = unzipSync(new Uint8Array(await response.arrayBuffer()));
  files['typeshow_replies.dict.yaml'] = encoder.encode(dictionary);

  const selected = `typeshow_${skin}`;
  const settings = {
    'squirrel.custom.yaml.example': /("style\/color_scheme(?:_dark)?": )typeshow_[a-z]+/g,
    'weasel.custom.yaml.example': /("style\/color_scheme(?:_dark)?": )typeshow_[a-z]+/g,
    'hamster.custom.yaml.example': /("keyboard\/useColorSchemaFor(?:Light|Dark)": )typeshow_[a-z]+/g,
    'typeshow.trime.yaml': /(    (?:__include: \/preset_color_schemes\/|(?:light|dark)_scheme: ))typeshow_[a-z]+/g,
  };
  for (const [name, pattern] of Object.entries(settings)) {
    const source = decoder.decode(files[name]);
    if (!source.match(pattern)) throw new Error('配色模板不完整，请刷新后重试。');
    files[name] = encoder.encode(source.replace(pattern, (_, prefix) => prefix + selected));
  }
  return new Blob([zipSync(files, { level: 1 })], { type: 'application/zip' });
}
