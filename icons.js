const paths = {
  dashboard: '<rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/>',
  keyboard: '<rect x="2" y="5" width="20" height="14" rx="3"/><path d="M6 9h.1m3.9 0h.1m3.9 0h.1m3.9 0h.1M6 12h.1m3.9 0h.1m3.9 0h.1m3.9 0h.1M8 15h8"/>',
  messages: '<path d="M7.5 16 3 19V6a2 2 0 0 1 2-2h12a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2z"/><path d="M8 8h7m-7 4h4m-2 7h7l4 2V9"/>',
  palette: '<path d="M12 3a9 9 0 1 0 0 18h1a2.1 2.1 0 0 0 1.6-3.5c-1.3-1.6-.1-3.5 1.8-3.5h2.1c1.9 0 3-1.4 2.6-3.3A9.2 9.2 0 0 0 12 3Z"/><circle cx="7.5" cy="12" r=".7"/><circle cx="10" cy="7.8" r=".7"/><circle cx="15" cy="8.1" r=".7"/>',
  book: '<path d="M12 6c-3-2-6-2-9-1v14c3-1 6-1 9 1 3-2 6-2 9-1V5c-3-1-6-1-9 1Zm0 0v14"/>',
  download: '<path d="M12 3v12m-5-5 5 5 5-5M4 16v3a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-3"/>',
  right: '<path d="m9 6 6 6-6 6"/>', left: '<path d="m15 6-6 6 6 6"/>',
  copy: '<rect x="8" y="8" width="12" height="13" rx="2"/><path d="M16 8V5a2 2 0 0 0-2-2H5a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h3"/>',
  trash: '<path d="M3 6h18M9 6V3h6v3m-10 0 1 14h12l1-14M10 10v6m4-6v6"/>',
  plus: '<path d="M12 5v14M5 12h14"/>', x: '<path d="m6 6 12 12M18 6 6 18"/>',
  search: '<circle cx="10.5" cy="10.5" r="6.5"/><path d="m16 16 5 5"/>',
  check: '<path d="m4 12 5 5L20 6"/>',
  edit: '<path d="m14 5 5 5m-14 9 4.5-1 11-11a1.8 1.8 0 0 0 0-2.5L19 3a1.8 1.8 0 0 0-2.5 0l-11 11Z"/>',
  drive: '<rect x="4" y="4" width="16" height="15" rx="2"/><path d="M4 14h16m-12 3h.1m3 0h.1"/>',
  corner: '<path d="M19 5v6a3 3 0 0 1-3 3H5m5-5-5 5 5 5"/>',
  leaf: '<path d="M20 3C10 2 3 8 5 15c2 6 10 5 13-1 2-4 2-8 2-11ZM4 21l10-12"/>',
};
export function icon(name) {
  return `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${paths[name] || ''}</svg>`;
}
export function fillIcons(root = document) {
  root.querySelectorAll('i[data-icon]').forEach(node => { node.outerHTML = icon(node.dataset.icon); });
}
