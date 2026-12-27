import assert from 'node:assert/strict';
import test from 'node:test';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { packed } from '../snapshot.js';

test('the reviewed snapshot has a reproducible digest', () => {
  const bytes = readFileSync(new URL('../snapshot.js', import.meta.url));
  assert.equal(createHash('sha256').update(bytes).digest('hex'), '8311539148e3b4d747dff4feb6ad23eae49daaebb966745270bf91d6a5557b5a');
});
test('all section references and coordinate pairs are complete', () => {
  const [lines, sections] = JSON.parse(packed);
  assert.equal(lines.length,596);
  assert.equal(sections.length,21933);
  let points = 0;
  for (const [i, path] of sections) {
    assert.ok(lines[i]);
    const count = [...path].filter(c=>c.charCodeAt(0)<95).length;
    assert.ok(count >= 4 && count % 2 === 0);
    assert.ok(path.charCodeAt(path.length-1)<95);
    points += count/2;
  }
  assert.equal(points,404646);
});
