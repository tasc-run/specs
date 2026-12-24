import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import vectors from './vectors.json' with { type: 'json' };

const draft = readFileSync(new URL('../rfcs/0001-cartridge-manifest.md', import.meta.url), 'utf8');

test('the example is an accepted vector', () => {
  const example = JSON.parse(draft.split('```json')[1].split('```')[0]);
  const accepted = vectors.find(row => row.accept);
  assert.ok(accepted);
  assert.deepEqual(accepted.value, example);
});

test('cases are unique and every rule has a negative example', () => {
  assert.equal(new Set(vectors.map(row => row.case)).size, vectors.length);
  for (const row of vectors) {
    assert.equal(typeof row.accept, 'boolean');
    assert.ok(row.case && Object.hasOwn(row, 'value'));
  }
  const rules = [...draft.matchAll(/^- \*\*(\w+)\*\*/gm)].map(match => match[1]);
  assert.deepEqual(new Set(vectors.filter(row => !row.accept).map(row => row.rule)), new Set(rules));
});
