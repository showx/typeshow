import { initComposer } from './composer.js';
import { fillIcons, icon } from './icons.js';
import { openInstall } from './install.js';

const $ = id => document.getElementById(id);
const skins = [
  { id: 'bamboo', name: '青竹', english: 'Bamboo', colors: ['#587054', '#a8bb8d', '#e4ebd0'] },
  { id: 'dusk', name: '暮山', english: 'Dusk', colors: ['#756383', '#ac97b7', '#e2dcea'] },
  { id: 'peach', name: '杏桃', english: 'Peach', colors: ['#ac7164', '#dca79b', '#f4dfcf'] },
  { id: 'ink', name: '墨夜', english: 'Midnight', colors: ['#353d4c', '#747b89', '#d5c9ab'] },
];
const defaults = [
  { code: 'sd', text: '收到，我稍后处理。', category: '工作' },
  { code: 'xx', text: '谢谢你的帮助！', category: '日常' },
  { code: 'nh', text: '你好，很高兴认识你。', category: '日常' },
  { code: 'lx', text: '有问题随时联系我。', category: '工作' },
  { code: 'hy', text: '会议结束后我联系你。', category: '工作' },
  { code: 'zk', text: '祝你今天一切顺利！', category: '日常' },
];
const views = { workspace: '输入工作台', replies: '快速回复', skins: '皮肤中心' };
const categories = ['全部', '工作', '日常'];
let quickCategory = '全部';
let managerCategory = '全部';
let editing = null;
let deleting = null;
let toastTimer;
function notify(message) {
  clearTimeout(toastTimer);
  $('toast').textContent = message;
  $('toast').hidden = false;
  toastTimer = setTimeout(() => { $('toast').hidden = true; }, 2500);
}
function stored(key) {
  try { return localStorage.getItem('typeshow.' + key); } catch { return null; }
}
function persist(key, value) {
  try { localStorage.setItem('typeshow.' + key, value); return true; }
  catch { notify('浏览器暂时无法保存设置，本次会话仍可使用'); return false; }
}
function loadReplies() {
  let records;
  try { records = JSON.parse(stored('replies')); } catch { /* Start with the included dictionary. */ }
  if (!Array.isArray(records)) return defaults.map(reply => ({ ...reply }));
  return records.filter(reply => reply && typeof reply.text === 'string' && /^[a-z]{1,20}$/.test(reply.code) && categories.slice(1).includes(reply.category));
}
function element(tag, className, text) {
  const node = document.createElement(tag);
  node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}
function iconButton(name, label, action) {
  const button = element('button', 'icon-button');
  button.innerHTML = icon(name);
  button.title = label;
  button.setAttribute('aria-label', label);
  button.addEventListener('click', action);
  return button;
}

fillIcons();
let replies = loadReplies();
const composer = initComposer({
  getReplies: () => replies,
  onStatus(status) {
    $('engine-status').textContent = { loading: '正在加载词库', ready: '本地引擎就绪', error: '词库未能加载' }[status];
  },
  notify,
});

function showView() {
  const hash = location.hash.slice(1);
  const current = Object.hasOwn(views, hash) ? hash : 'workspace';
  for (const key of Object.keys(views)) $(key + '-view').hidden = key !== current;
  for (const link of document.querySelectorAll('[data-view]')) {
    const active = link.dataset.view === current;
    link.classList.toggle('active', active);
    if (active) link.setAttribute('aria-current', 'page');
    else link.removeAttribute('aria-current');
  }
  document.title = views[current] + ' · 竹序输入法';
}
window.addEventListener('hashchange', () => {
  showView();
  if (location.hash !== '#workspace' || document.activeElement !== $('editor')) window.scrollTo(0, 0);
});
showView();

let selectedSkin;
function renderSkins(id) {
  selectedSkin = skins.find(skin => skin.id === id)?.id || 'bamboo';
  document.body.dataset.skin = selectedSkin;
  const cards = skins.map(skin => {
    const chosen = skin.id === selectedSkin;
    return `<button class="skin-choice${chosen ? ' chosen' : ''}" data-skin="${skin.id}" aria-pressed="${chosen}">
      <span class="skin-art" aria-hidden="true"><span class="sample-keys"><span class="keycap">A</span><span class="keycap">S</span><span class="keycap">D</span></span>${chosen ? '<span class="selected-check">' + icon('check') + '</span>' : ''}</span>
      <span class="skin-info"><span><span class="skin-name">${skin.name}</span><span class="skin-english" lang="en">${skin.english}</span></span><span class="swatches" aria-hidden="true">${skin.colors.map(color => '<i style="background:' + color + '"></i>').join('')}</span></span></button>`;
  }).join('');
  $('skin-grid').innerHTML = cards;
  $('all-skins').innerHTML = cards;
}
renderSkins(stored('skin'));
for (const grid of [$('skin-grid'), $('all-skins')]) {
  grid.addEventListener('click', event => {
    const card = event.target.closest('button[data-skin]');
    if (!card || card.dataset.skin === selectedSkin) return;
    renderSkins(card.dataset.skin);
    const saved = persist('skin', selectedSkin);
    grid.querySelector('.chosen').focus({ preventScroll: true });
    if (saved) notify('已应用「' + skins.find(skin => skin.id === selectedSkin).name + '」皮肤');
  });
}

function drawFilters(container, current, onSelect) {
  container.replaceChildren(...categories.map(category => {
    const button = element('button', category === current ? 'selected' : '', category);
    button.setAttribute('aria-pressed', String(category === current));
    button.addEventListener('click', () => {
      onSelect(category);
      container.querySelector('[aria-pressed="true"]').focus({ preventScroll: true });
    });
    return button;
  }));
}
function insertReply(reply) {
  if ($('workspace-view').hidden) {
    location.hash = 'workspace';
    showView();
  }
  composer.insertText(reply.text);
  $('editor').scrollIntoView({ block: 'nearest' });
}
function renderQuick() {
  drawFilters($('quick-filters'), quickCategory, category => { quickCategory = category; renderQuick(); });
  const matches = replies.filter(reply => quickCategory === '全部' || reply.category === quickCategory).slice(0, 4);
  const nodes = matches.map(reply => {
    const button = element('button', 'quick-row');
    button.title = '插入：' + reply.text;
    button.append(element('span', 'phrase', reply.text), element('span', 'shortcode', '/' + reply.code));
    button.addEventListener('mousedown', event => event.preventDefault());
    button.addEventListener('click', () => insertReply(reply));
    return button;
  });
  $('quick-list').replaceChildren(...(nodes.length ? nodes : [element('p', 'empty', '这个分类里还没有短语。')]));
}
function renderManager() {
  drawFilters($('manager-filters'), managerCategory, category => { managerCategory = category; renderManager(); });
  const search = $('reply-search').value.trim().toLowerCase();
  const matches = replies.filter(reply =>
    (managerCategory === '全部' || managerCategory === reply.category) &&
    (reply.text.toLowerCase().includes(search) || ('/' + reply.code).includes(search)));
  const rows = matches.map(reply => {
    const row = element('div', 'managed-row');
    const actions = element('div', 'row-actions');
    actions.append(
      iconButton('corner', '插入短语 /' + reply.code, () => insertReply(reply)),
      iconButton('edit', '编辑短语 /' + reply.code, () => openReply(reply)),
      iconButton('trash', '删除短语 /' + reply.code, () => {
        deleting = reply.code;
        $('delete-preview').textContent = reply.text;
        $('delete-dialog').showModal();
      }),
    );
    row.append(element('span', 'managed-text', reply.text), element('span', 'shortcode', '/' + reply.code), element('span', 'category-tag', reply.category), actions);
    return row;
  });
  $('managed-replies').replaceChildren(...(rows.length ? rows : [element('p', 'empty', search ? '没有找到匹配的短语。' : '这个分类里还没有短语。')]));
}
function updateReplies(message) {
  const saved = persist('replies', JSON.stringify(replies));
  renderQuick();
  renderManager();
  composer.refresh();
  if (saved) notify(message);
}
function openReply(reply = null) {
  editing = reply?.code ?? null;
  $('form-title').textContent = reply ? '编辑短语' : '添加短语';
  $('reply-text').value = reply?.text ?? '';
  $('reply-code').value = reply?.code ?? '';
  const category = $('workspace-view').hidden ? managerCategory : quickCategory;
  $('reply-category').value = reply?.category ?? (category === '全部' ? '工作' : category);
  $('form-error').textContent = '';
  $('reply-dialog').showModal();
  $('reply-text').focus();
}
$('reply-form').addEventListener('submit', event => {
  event.preventDefault();
  const reply = { code: $('reply-code').value.trim(), text: $('reply-text').value.trim(), category: $('reply-category').value };
  if (!reply.text) { $('form-error').textContent = '请填写回复内容。'; $('reply-text').focus(); return; }
  if (replies.some(item => item.code === reply.code && item.code !== editing)) {
    $('form-error').textContent = '这个简码已被使用，请换一个。';
    $('reply-code').focus(); return;
  }
  const pos = replies.findIndex(item => item.code === editing);
  if (pos >= 0) replies[pos] = reply;
  else replies.unshift(reply);
  $('reply-dialog').close();
  updateReplies(pos >= 0 ? '短语已更新' : '已添加短语');
});
$('confirm-delete').addEventListener('click', () => {
  replies = replies.filter(reply => reply.code !== deleting);
  $('delete-dialog').close();
  updateReplies('已删除短语');
});
$('export-replies').addEventListener('click', async () => {
  let source;
  try {
    const { makeReplyDictionary } = await import('./platforms/personalize.js');
    source = makeReplyDictionary(replies);
  } catch {
    notify('未能生成快回词典，请重试');
    return;
  }
  const url = URL.createObjectURL(new Blob([source], { type: 'text/plain;charset=utf-8' }));
  const link = document.createElement('a');
  link.href = url; link.download = 'typeshow_replies.dict.yaml'; link.click();
  setTimeout(() => URL.revokeObjectURL(url), 2000);
  notify('词典已导出' + (replies.some(reply => /[\t\r\n]/.test(reply.text)) ? '，换行和制表符已转为空格' : ''));
});
$('add-quick').addEventListener('click', () => openReply());
$('add-reply').addEventListener('click', () => openReply());
$('reply-search').addEventListener('input', renderManager);
$('guide').addEventListener('click', () => $('help-dialog').showModal());
$('install').addEventListener('click', () => openInstall({
  skin: selectedSkin, skinName: skins.find(skin => skin.id === selectedSkin).name, replies: replies.map(reply => ({ ...reply })),
}));
document.querySelectorAll('[data-close]').forEach(button => button.addEventListener('click', () => $(button.dataset.close).close()));
document.querySelectorAll('dialog.modal').forEach(dialog => dialog.addEventListener('click', event => {
  const box = dialog.getBoundingClientRect();
  if (event.target === dialog && (event.clientX < box.left || event.clientX > box.right || event.clientY < box.top || event.clientY > box.bottom)) dialog.close();
}));
window.addEventListener('storage', event => {
  if (event.key === null || event.key === 'typeshow.skin') renderSkins(stored('skin'));
  if (event.key === null || event.key === 'typeshow.replies') {
    replies = loadReplies(); renderQuick(); renderManager(); composer.refresh();
  }
});
renderQuick();
renderManager();
