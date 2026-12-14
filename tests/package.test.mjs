import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';
import { makeInstallPackage, makeReplyDictionary } from '../platforms/personalize.js';
import { unzipSync } from '../platforms/vendor/fflate.js';

test('personalized ZIP keeps both dictionaries and replaces replies and client colors', async t => {
  const zip = await readFile(new URL('../platforms/typeshow-rime.zip', import.meta.url));
  t.mock.method(globalThis, 'fetch', async () => new Response(zip));
  const file = await makeInstallPackage({
    skin: 'peach',
    replies: [{ code: 'yc', text: '#会议\n议程\t已发送。' }],
  });
  assert.equal(file.type, 'application/zip');
  const original = unzipSync(zip);
  const actual = unzipSync(new Uint8Array(await file.arrayBuffer()));
  assert.deepEqual(Object.keys(actual).sort(), Object.keys(original).sort());
  for (const name of ['typeshow_pinyin.dict.yaml', 'typeshow_wubi86.dict.yaml']) {
    assert.ok(actual[name]?.length);
    assert.deepEqual(actual[name], original[name]);
  }
  const text = name => new TextDecoder().decode(actual[name]);
  assert.equal(text('typeshow_replies.dict.yaml').split('# no comment\n')[1], '#会议 议程 已发送。\tyc\n');
  const android = text('typeshow.trime.yaml');
  assert.equal(Object.keys(actual).filter(name => /^typeshow.*\.yaml$/.test(name)).length, 7);
  const palettes = android.split(/^  typeshow_[a-z]+:$/m).slice(1);
  assert.equal(palettes.length, 4);
  for (const palette of palettes) {
    const color = key => palette.match(new RegExp('^    ' + key + ': "(0x[0-9A-F]+)"', 'm'))?.[1];
    assert.ok(color('text_color'));
    assert.equal(color('hilited_text_color'), color('text_color'));
    assert.notEqual(color('hilited_text_color'), color('hilited_candidate_text_color'));
  }
  assert.match(android, /__include: \/preset_color_schemes\/typeshow_peach/);
  for (const key of ['light_scheme', 'dark_scheme']) assert.ok(android.includes(key + ': typeshow_peach'));
  for (const client of ['weasel', 'squirrel']) {
    const config = text(client + '.custom.yaml.example');
    assert.match(config, /"style\/color_scheme": typeshow_peach/);
    assert.match(config, /"style\/color_scheme_dark": typeshow_peach/);
  }
  const ios = text('hamster.custom.yaml.example');
  assert.match(ios, /"keyboard\/useColorSchemaForLight": typeshow_peach/);
  assert.match(ios, /"keyboard\/useColorSchemaForDark": typeshow_peach/);
});

test('empty replies use the unselectable placeholder and invalid codes are rejected', () => {
  assert.match(makeReplyDictionary([]), /# no comment\n暂无快速回复\t0\n$/);
  assert.throws(() => makeReplyDictionary([{ code: '2', text: '内容' }]), /简码/);
});

test('aborting packaging terminates the worker without falling back to the main thread', async t => {
  const previous = globalThis.Worker;
  t.after(() => {
    if (previous === undefined) delete globalThis.Worker;
    else globalThis.Worker = previous;
  });
  let terminated = false;
  globalThis.Worker = class {
    postMessage() {}
    terminate() { terminated = true; }
  };
  const controller = new AbortController();
  const job = makeInstallPackage({ skin: 'bamboo', replies: [] }, { signal: controller.signal });
  controller.abort();
  await assert.rejects(job, { name: 'AbortError' });
  assert.equal(terminated, true);
});
