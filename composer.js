import { loadEngine } from './engine/index.js';

const PAGE_SIZE = 5;
const SAMPLE = { pinyin: 'ni', wubi: 'wq' };
const punctuation = { ',': '，', '.': '。', '?': '？', '!': '！', ';': '；', ':': '：' };

function setting(key, defaultValue) {
  try { return localStorage.getItem(key) || defaultValue; } catch { return defaultValue; }
}

function saveSetting(key, value) {
  try { localStorage.setItem(key, value); } catch { /* Storage can be disabled. */ }
}

export function initComposer({ getReplies = () => [], onStatus = () => {}, notify = () => {} } = {}) {
  const byId = id => document.getElementById(id);
  const editor = byId('editor');
  const list = byId('candidate-list');
  const modes = byId('mode-switch');
  const language = byId('language-toggle');
  const prev = byId('page-prev');
  const next = byId('page-next');
  let mode = setting('typeshow.inputMode', 'pinyin') === 'wubi' ? 'wubi' : 'pinyin';
  let chinese = setting('typeshow.language', 'zh') !== 'en';
  let engine;
  let loading;
  let loadError = false;
  let nativeComposition = null;
  let nativeInsertion = null;
  let committing = false;
  let pending = null;
  let candidates = [];
  let page = 0;

  function updateCount() {
    const value = editor.value;
    const committed = pending ? value.slice(0, pending.start) + value.slice(pending.start + pending.code.length) : value;
    byId('character-count').textContent = String(Array.from(committed).length);
  }

  function renderPage() {
    const pages = Math.ceil(candidates.length / PAGE_SIZE);
    page = Math.max(0, Math.min(page, pages - 1));
    const fragment = document.createDocumentFragment();
    for (const [index, item] of candidates.slice(page * PAGE_SIZE, (page + 1) * PAGE_SIZE).entries()) {
      const button = document.createElement('button');
      button.type = 'button';
      button.dataset.index = String(index);
      if (index === 0) button.classList.add('first');
      const number = document.createElement('small');
      number.textContent = String(index + 1);
      const word = document.createElement('span');
      word.textContent = item.text;
      button.title = `${index + 1} · ${item.text}`;
      button.append(number, word);
      fragment.append(button);
    }
    if (!candidates.length) {
      const hint = document.createElement('span');
      hint.className = 'candidate-hint';
      hint.textContent = !chinese && !pending ? '英文直输' : pending?.code.startsWith('/') ? '没有匹配的快捷回复' : loadError ? '词库未能加载' : !engine ? '正在载入词库…' : pending ? '暂无候选，回车保留原码' : '继续输入以查看候选词';
      fragment.append(hint);
    }
    list.replaceChildren(fragment);
    list.scrollLeft = 0;
    byId('page-indicator').textContent = pages ? `${page + 1} / ${pages}` : '—';
    prev.disabled = page === 0;
    next.disabled = page + 1 >= pages;
  }

  function replyCandidates(code) {
    const prefix = code.slice(1).toLowerCase();
    const rows = getReplies().map(reply => ({ ...reply, code: String(reply.code).replace(/^\//, '').toLowerCase() }));
    return rows.filter(row => row.code.startsWith(prefix) && row.text)
      .sort((a, b) => Number(b.code === prefix) - Number(a.code === prefix));
  }

  function refresh() {
    const preview = chinese && !pending && !editor.value;
    const code = pending?.code || (preview ? SAMPLE[mode] : '');
    byId('candidate-label').textContent = preview ? '候选预览' : '候选词';
    byId('candidate-code').textContent = code;
    byId('cancel-code').hidden = !pending;
    candidates = code.startsWith('/') ? replyCandidates(code) : (engine?.lookup(code, 100) || []);
    for (const button of modes.querySelectorAll('button[data-mode]')) {
      button.classList.toggle('is-active', button.dataset.mode === mode);
      button.setAttribute('aria-pressed', String(button.dataset.mode === mode));
    }
    const label = language.querySelector('[data-language-label]') || language;
    label.textContent = chinese ? '中' : 'EN';
    language.setAttribute('aria-pressed', String(chinese));
    language.title = chinese ? '切换到英文直输' : '切换到中文输入';
    updateCount();
    renderPage();
  }

  function load() {
    const requested = mode;
    engine = null;
    loadError = false;
    onStatus('loading');
    loading = loadEngine(mode).then(result => {
      if (mode === requested) {
        engine = result;
        onStatus('ready');
        refresh();
      }
      return result;
    }).catch(() => {
      if (mode === requested) {
        loadError = true;
        onStatus('error');
        refresh();
      }
    });
    refresh();
  }

  function replacePending(code) {
    if (!pending) {
      pending = { start: editor.selectionStart, original: editor.value.slice(editor.selectionStart, editor.selectionEnd), code: '' };
      editor.setRangeText(code, editor.selectionStart, editor.selectionEnd, 'end');
    } else {
      editor.setRangeText(code, pending.start, pending.start + pending.code.length, 'end');
    }
    pending.code = code;
    page = 0;
    refresh();
  }

  function restoreSelection() {
    if (!pending) return;
    const { start, code, original } = pending;
    pending = null;
    editor.setRangeText(original, start, start + code.length, 'select');
  }

  function focus() { editor.focus({ preventScroll: true }); }

  // Browsers scroll the caret into view, but the candidate row sits below it.
  function revealCandidates() {
    if (document.activeElement !== editor || !matchMedia('(pointer: coarse)').matches) return;
    requestAnimationFrame(() => {
      if (document.activeElement !== editor) return;
      const { offsetTop, height, scale } = window.visualViewport;
      if (scale !== 1) return;
      const spaceAbove = editor.getBoundingClientRect().top - offsetTop - 8;
      const overflow = list.getBoundingClientRect().bottom + 12 - offsetTop - height;
      if (overflow > 0 && spaceAbove > 0) window.scrollBy(0, Math.min(overflow, spaceAbove));
    });
  }
  window.visualViewport?.addEventListener('resize', revealCandidates);
  if (window.visualViewport) editor.addEventListener('focus', revealCandidates);

  // Touch selection handles and keyboard cursor gestures can move the caret
  // without a pointerdown or an arrow key. Leave the old text where it is.
  function checkCaret(inputType) {
    if (!pending || nativeComposition) return;
    const end = pending.start + pending.code.length;
    // Gboard selects the final character just before sending Backspace.
    const deletingLast = inputType === 'deleteContentBackward' && editor.selectionStart === end - 1;
    if ((editor.selectionStart === end || deletingLast) && editor.selectionEnd === end &&
        editor.value.slice(pending.start, end) === pending.code) return;
    pending = null;
    page = 0;
    refresh();
  }

  function insertText(text) {
    if (typeof text !== 'string') return;
    if (nativeComposition) editor.blur();
    focus();
    checkCaret();
    restoreSelection();
    // Keeping the committed edit on the browser undo stack lets Cmd/Ctrl+Z undo a whole conversion.
    committing = true;
    try {
      if (!document.execCommand?.('insertText', false, text)) {
        editor.setRangeText(text, editor.selectionStart, editor.selectionEnd, 'end');
        editor.dispatchEvent(new Event('input', { bubbles: true }));
      }
    } finally {
      committing = false;
    }
    page = 0;
    refresh();
  }

  function preferredText() {
    if (!pending) return '';
    // A lone slash previews shortcuts, but may be part of a fraction or path.
    return pending.code === '/' ? '/' : candidates[page * PAGE_SIZE]?.text || pending.code;
  }

  function settle() {
    checkCaret();
    if (pending) insertText(preferredText());
  }

  function choose(index) {
    checkCaret();
    const candidate = candidates[page * PAGE_SIZE + index];
    if (candidate) {
      insertText(candidate.text);
    } else if (pending && !engine && !loadError && !pending.code.startsWith('/')) {
      const current = pending;
      const code = pending.code;
      loading.then(() => {
        if (current === pending && code === pending.code && engine) choose(index);
      });
    }
  }

  function cancel() {
    if (nativeComposition) editor.blur();
    restoreSelection();
    page = 0;
    refresh();
    focus();
  }

  function canStartReply(start) {
    return chinese || start === 0 || /[\s\u3000-\u9fff]/.test(editor.value[start - 1]);
  }

  function handleKey(key) {
    const code = pending?.code || '';
    if (pending) {
      if (key === 'Escape') { cancel(); return true; }
      if (key === 'Enter') { insertText(code); return true; }
      if (key === 'Backspace') {
        if (code.length === 1) cancel();
        else replacePending(code.slice(0, -1));
        return true;
      }
      if (key === '-' || key === '+') {
        page += key === '+' ? 1 : -1;
        renderPage();
        return true;
      }
      if (code !== '/' && (key === ' ' || /^[1-5]$/.test(key))) {
        if (candidates.length || (!engine && !loadError && !code.startsWith('/'))) {
          choose(key === ' ' ? 0 : Number(key) - 1);
          return true;
        }
        insertText(code);
        return false;
      }
    }
    if (code.startsWith('/') && /^[a-z]$/i.test(key)) {
      replacePending(code + key.toLowerCase());
      return true;
    }
    if (chinese && (/^[a-z]$/i.test(key) || (mode === 'pinyin' && key === "'" && !!code))) {
      if (mode === 'wubi' && code.length === 4) settle();
      replacePending((pending?.code || '') + key.toLowerCase());
      return true;
    }
    if (key === '/') {
      settle();
      if (code === '/' || !canStartReply(editor.selectionStart)) return false;
      replacePending('/');
      return true;
    }
    if (key.length === 1 && chinese && Object.hasOwn(punctuation, key)) {
      insertText(preferredText() + punctuation[key]);
      return true;
    }
    if (pending && (key.length === 1 || ['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Home', 'End', 'Tab', 'Delete'].includes(key))) settle();
    return false;
  }

  editor.addEventListener('keydown', event => {
    if (nativeComposition || event.isComposing || event.keyCode === 229) return;
    checkCaret();
    if (event.ctrlKey || event.metaKey || event.altKey) {
      if (pending && !['Control', 'Meta', 'Alt'].includes(event.key)) settle();
      return;
    }
    if (handleKey(event.key)) event.preventDefault();
  });

  editor.addEventListener('beforeinput', event => {
    if (nativeComposition || committing || event.isComposing) return;
    checkCaret(event.inputType);
    if (!event.cancelable) {
      if (event.inputType === 'insertText' || (pending && event.inputType === 'deleteContentBackward')) {
        nativeInsertion = captureRange();
      }
      return;
    }
    if (event.inputType === 'deleteContentBackward' && pending) {
      event.preventDefault(); handleKey('Backspace');
    } else if (event.inputType === 'insertLineBreak' && pending) {
      event.preventDefault(); handleKey('Enter');
    } else if (event.inputType === 'insertText' && event.data?.length === 1) {
      if (handleKey(event.data)) event.preventDefault();
    } else if (event.inputType === 'insertText' && /^\/?[a-z]+(?:['’][a-z]+)* ?$/i.test(event.data || '') &&
               (chinese || pending?.code.startsWith('/') || (event.data.startsWith('/') && canStartReply(editor.selectionStart)))) {
      event.preventDefault();
      for (const key of event.data.replaceAll('’', "'")) {
        if (!handleKey(key)) insertText(key);
      }
    } else if (pending) {
      settle();
    }
  });
  editor.addEventListener('pointerdown', () => { if (!nativeComposition) settle(); });
  editor.addEventListener('paste', settle);
  editor.addEventListener('cut', settle);
  // Some Android keyboards repeatedly replace a marked word. Read the actual
  // range instead of replaying event.data (which may contain the whole word).
  function captureRange() {
    const start = pending?.start ?? editor.selectionStart;
    return {
      start,
      original: pending?.original ?? editor.value.slice(start, editor.selectionEnd),
      before: editor.value.slice(0, start),
      after: editor.value.slice(editor.selectionEnd),
    };
  }

  function readNativeRange(range, finished) {
    const { start, original, before, after } = range;
    const value = editor.value;
    const end = value.length - after.length;
    const text = value.slice(start, end);
    const code = text.replace(/ $/, '');
    const valid = code.startsWith('/')
      ? canStartReply(start) && /^\/[a-z]{0,20}$/i.test(code)
      : chinese && (mode === 'wubi' ? /^[a-z]{1,4}$/i : /^[a-z][a-z'’]{0,127}$/i).test(code);
    if (valid && value.startsWith(before) && value.endsWith(after) && editor.selectionEnd === end) {
      if (pending?.code !== code) {
        pending = { start, original, code };
        page = 0;
        refresh();
      }
      if (finished && text.endsWith(' ')) {
        if (code !== '/' && candidates.length) {
          pending.code = text;
          choose(0);
        } else {
          pending = null;
          refresh();
        }
      }
    } else {
      pending = null;
      page = 0;
      refresh();
    }
  }

  editor.addEventListener('compositionstart', () => {
    checkCaret();
    nativeComposition = captureRange();
  });
  editor.addEventListener('compositionend', () => {
    const range = nativeComposition;
    nativeComposition = null;
    if (range) readNativeRange(range, true);
  });
  editor.addEventListener('input', () => {
    if (committing) return;
    if (nativeComposition) readNativeRange(nativeComposition, false);
    else if (nativeInsertion) {
      const range = nativeInsertion;
      nativeInsertion = null;
      readNativeRange(range, true);
    } else {
      checkCaret();
      refresh();
    }
  });

  // Keep the text selection while clicking candidates or paging with the mouse.
  const cancelButton = byId('cancel-code');
  for (const control of [list, prev, next, modes, language, cancelButton]) control.addEventListener('mousedown', event => event.preventDefault());
  cancelButton.addEventListener('click', cancel);
  list.addEventListener('click', event => {
    const button = event.target.closest('button[data-index]');
    if (button) choose(Number(button.dataset.index));
  });
  prev.addEventListener('click', () => { page--; renderPage(); });
  next.addEventListener('click', () => { page++; renderPage(); });
  modes.addEventListener('click', event => {
    const button = event.target.closest('button[data-mode]');
    if (!button) return;
    settle();
    mode = button.dataset.mode;
    chinese = true;
    page = 0;
    saveSetting('typeshow.inputMode', mode);
    saveSetting('typeshow.language', 'zh');
    load();
    focus();
  });
  language.addEventListener('click', () => {
    settle();
    chinese = !chinese;
    saveSetting('typeshow.language', chinese ? 'zh' : 'en');
    page = 0;
    refresh();
  });
  byId('clear-text').addEventListener('click', () => {
    pending = null;
    editor.select();
    if (editor.value) insertText('');
    page = 0;
    refresh();
    focus();
  });
  byId('copy-text').addEventListener('click', async () => {
    settle();
    if (!editor.value) { notify('请先输入要复制的文字'); return; }
    try {
      await navigator.clipboard.writeText(editor.value);
    } catch {
      const { selectionStart, selectionEnd } = editor;
      editor.select();
      const copied = document.execCommand('copy');
      editor.setSelectionRange(selectionStart, selectionEnd);
      if (!copied) { notify('请选中文字后复制'); return; }
    }
    notify('已复制到剪贴板');
  });
  load();
  return { insertText, focus, refresh };
}
