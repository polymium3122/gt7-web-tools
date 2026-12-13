import test from 'node:test';
import assert from 'node:assert/strict';
import { copyText } from '../src/sharing/clipboard.ts';

test('reports success only after the clipboard write resolves', async () => {
  let written;
  assert.equal(await copyText('snapshot', {async writeText(text) { written = text; }}), true);
  assert.equal(written, 'snapshot');
});

test('clipboard denial or missing support allows a manual-copy fallback', async () => {
  assert.equal(await copyText('snapshot'), false);
  assert.equal(await copyText('snapshot', {async writeText() { throw new Error('denied'); }}), false);
});
