import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { test, before, after } from 'node:test';
import { chromium, devices } from 'playwright-core';

let server, browser, url;
before(async () => {
  server = spawn(process.execPath, ['web.mjs', '--port', '0'], { stdio: ['ignore', 'pipe', 'inherit'] });
  const [line] = await once(server.stdout, 'data');
  url = line.toString().match(/http:\/\/\S+/)[0];
  browser = await chromium.launch({ channel: 'chrome' });
});
after(async () => {
  server?.kill();
  await browser?.close();
});

async function phone(t) {
  const page = await browser.newPage({ ...devices['Pixel 5'], viewport: { width: 360, height: 740 } });
  t.after(() => page.close());
  page.setDefaultTimeout(5000);
  const cdp = await page.context().newCDPSession(page);
  const editor = page.locator('#editor');
  const ready = () => page.waitForFunction(() => document.querySelector('#engine-status').textContent === '本地引擎就绪');
  await page.goto(url);
  await ready();
  await editor.tap();
  return {
    page, editor, ready,
    insert: text => cdp.send('Input.insertText', { text }),
    compose: text => cdp.send('Input.imeSetComposition', { text, selectionStart: text.length, selectionEnd: text.length }),
    clear: () => page.locator('#clear-text').tap(),
  };
}

test('repeated IME replacements preview the whole code and preserve native Chinese commits', async t => {
  const { page, editor, compose, insert } = await phone(t);
  await compose('ni');
  await compose('nihao');
  assert.equal(await page.locator('#candidate-code').innerText(), 'nihao');
  await page.locator('#candidate-list button').first().tap();
  assert.equal(await editor.inputValue(), '你好');
  await compose('shijie');
  await insert('世界');
  assert.equal(await editor.inputValue(), '你好世界');
  await editor.evaluate(e => e.setSelectionRange(1, 3));
  await compose('hao');
  await page.locator('#cancel-code').tap();
  assert.equal(await editor.inputValue(), '你好世界');
  await insert('！');
  assert.equal(await editor.inputValue(), '你！界');
});

test('batch commits, five-stroke input and slash shortcuts work with a soft keyboard', async t => {
  const { page, editor, ready, compose, insert, clear } = await phone(t);
  for (const parts of [['nihao '], ['ni', 'hao ']]) {
    for (const part of parts) await insert(part);
    assert.equal(await editor.inputValue(), '你好');
    await clear();
  }
  await page.locator('[data-mode=wubi]').tap();
  await ready();
  await compose('wqvb');
  await insert('wqvb ');
  assert.equal(await editor.inputValue(), '你好');
  await clear();
  await insert('/');
  await compose('sd');
  await insert('sd');
  await insert(' ');
  assert.equal(await editor.inputValue(), '收到，我稍后处理。');
});

test('moving the cursor does not overwrite text and literal slashes stay literal', async t => {
  const { page, editor, insert, clear } = await phone(t);
  await insert('ni');
  await editor.evaluate(e => e.setSelectionRange(0, 0));
  await insert('hao ');
  assert.equal(await editor.inputValue(), '好ni');
  await clear();
  await page.keyboard.type('1/2');
  await page.locator('#language-toggle').tap();
  await page.keyboard.type(' https://example.com/abc');
  assert.equal(await editor.inputValue(), '1/2 https://example.com/abc');
});

test('Gboard preselects the final character on backspace, then resumes the same code', async t => {
  const { page, editor, insert, ready } = await phone(t);
  await page.locator('[data-mode=wubi]').tap();
  await ready();
  await insert('wqvb');
  await editor.evaluate(e => {
    e.setSelectionRange(3, 4);
    const options = { inputType: 'deleteContentBackward', bubbles: true };
    if (e.dispatchEvent(new InputEvent('beforeinput', { ...options, cancelable: true }))) {
      e.setRangeText('', 3, 4, 'end');
    }
    e.dispatchEvent(new InputEvent('input', options));
  });
  assert.equal(await page.locator('#candidate-code').innerText(), 'wqv');
  await insert('b');
  await insert(' ');
  assert.equal(await editor.inputValue(), '你好');
});

test('long shortcuts leave the action buttons visible and insert at the original caret', async t => {
  const { page, editor, insert } = await phone(t);
  await insert('甲乙');
  await editor.evaluate(e => e.setSelectionRange(1, 1));
  await page.locator('[data-view=replies]').tap();
  await page.locator('#add-reply').tap();
  await page.locator('#reply-text').fill('好');
  await page.locator('#reply-code').fill('a'.repeat(20));
  await page.locator('#reply-form button[type=submit]').tap();
  const row = page.locator('.managed-row').first();
  const code = await row.locator('.shortcode').boundingBox();
  const actions = await row.locator('.row-actions').boundingBox();
  assert.ok(code.x + code.width <= actions.x);
  await row.locator('button').first().tap();
  assert.equal(await editor.inputValue(), '甲好乙');
});

test('candidate strip scrolls independently and remains above the soft keyboard', async t => {
  const { page, insert } = await phone(t);
  await insert('/');
  const list = page.locator('#candidate-list');
  assert.ok(await list.evaluate(e => e.scrollWidth > e.clientWidth &&
    [...e.children].every(button => button.scrollWidth <= button.clientWidth)));
  await list.evaluate(e => { e.scrollLeft = e.scrollWidth; });
  await page.locator('#page-next').tap();
  assert.equal(await list.evaluate(e => e.scrollLeft), 0);
  await page.setViewportSize({ width: 360, height: 270 });
  await page.waitForFunction(() => document.querySelector('#candidate-list').getBoundingClientRect().bottom <= innerHeight);
  assert.ok((await page.locator('#editor').boundingBox()).y >= 0);
});

test('Android installation opens on the correct tab and prepares a ZIP in a worker', async t => {
  const { page } = await phone(t);
  await page.setViewportSize({ width: 320, height: 630 });
  const worker = page.waitForEvent('worker');
  await page.locator('#install').tap();
  assert.equal(await page.locator('[role=tab][aria-selected=true]').innerText(), 'Android');
  assert.match((await worker).url(), /package-worker\.js$/);
  await page.locator('.ts-install-download[href^="blob:"]').waitFor();
  assert.ok(await page.locator('.ts-install').evaluate(e => e.scrollWidth <= e.clientWidth));
  assert.ok(await page.locator('.ts-install-download').evaluate(e => e.getBoundingClientRect().bottom <= innerHeight));
});
