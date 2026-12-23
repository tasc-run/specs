import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';

const read = path => readFileSync(new URL(path, import.meta.url), 'utf8');
const vectors = JSON.parse(read('vectors.json'));
const draft = read('../rfcs/0001-cartridge-manifest.md');

test('the example is an accepted vector', () => {
  const example = JSON.parse(draft.split('```json')[1].split('```')[0]);
  assert.deepEqual(vectors.find(row => row.accept).value, example);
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
