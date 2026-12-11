/* Run with: node js/tests/mobi.test.js
 * Builds a tiny MOBI file in memory and checks the parser, chapter split,
 * internal links and the PalmDOC decompressor. No dependencies. */
const fs = require('fs');
const path = require('path');
const assert = require('assert');

// --- stubs for browser globals used by the reader code ---
global.R = {};
global.clean = async (body) => body.innerHTML;
global.DOMParser = class { parseFromString(h) { return { body: { innerHTML: h }, querySelectorAll: () => [] }; } };
const src = fs.readFileSync(path.join(__dirname, '../src/modules/reader/formats/mobi.js'), 'utf8');
new Function(src + ';Object.assign(globalThis,{mobiParse,mobiMeta,loadMobi,palm})')();

// --- fixture: two uncompressed text records, UTF-8, one internal link ---
function buildMobi() {
  const text = Buffer.from(
    '<html><head></head><body><h1>Chap One</h1><p>Hello <a filepos=0000000090>link</a></p>' +
    '<mbp:pagebreak/><h1>Chap Two</h1><p>Caf\u00e9 world</p></body></html>', 'utf8');
  const recs = [text.subarray(0, 60), text.subarray(60)];
  const hl = 232, name = Buffer.from('Test Book');
  const r0 = Buffer.alloc(16 + hl + 20);
  r0.writeUInt16BE(1, 0);                 // compression: none
  r0.writeUInt32BE(text.length, 4);       // text length
  r0.writeUInt16BE(recs.length, 8);       // text record count
  r0.write('MOBI', 16);
  r0.writeUInt32BE(hl, 20);
  r0.writeUInt32BE(65001, 28);            // UTF-8
  r0.writeUInt32BE(6, 36);                // MOBI version 6
  r0.writeUInt32BE(0xFFFFFFFF, 108);      // no images
  r0.writeUInt32BE(16 + hl, 84);          // full name offset
  r0.writeUInt32BE(name.length, 88);
  name.copy(r0, 16 + hl);
  const records = [r0, ...recs];
  const head = Buffer.alloc(78 + 8 * records.length + 2);
  head.writeUInt16BE(records.length, 76);
  let off = head.length;
  records.forEach((r, i) => { head.writeUInt32BE(off, 78 + i * 8); off += r.length; });
  return Buffer.concat([head, ...records]);
}

(async () => {
  const blob = new Blob([buildMobi()]);
  const M = await mobiParse(blob);
  assert.deepStrictEqual(mobiMeta(M), { title: 'Test Book' });
  assert.strictEqual(M.nt, 2);

  await loadMobi(blob);
  assert.deepStrictEqual(R.ch.map(c => c.t), ['Chap One', 'Chap Two']);
  assert.strictEqual(R.fp.fp90, 1, 'link target maps to the second section');
  assert.ok((await R.ch[0].get()).includes('href="#fp90"'), 'filepos link becomes an anchor link');
  assert.ok((await R.ch[1].get()).includes('Caf\u00e9'), 'UTF-8 text decodes');

  // PalmDOC: literal "abc", then copy 6 bytes from 3 back -> "abcabcabc"
  assert.strictEqual(Buffer.from(palm(Uint8Array.from([3, 97, 98, 99, 0x80, 0x1b]))).toString(), 'abcabcabc');

  console.log('mobi tests passed');
})().catch(e => { console.error(e); process.exit(1); });
