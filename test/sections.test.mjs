import assert from 'node:assert/strict';
import test from 'node:test';
import { railSections, packed } from '@takumi_dev/jp-rail-data';

// 生成処理と同じ単位で再圧縮し、各区間が独立して復元されることを確認する。
function encode(coordinates) {
  let path = '';
  const previous = [0, 0];
  for (const point of coordinates) {
    assert.equal(point.length, 2);
    assert.ok(Math.abs(point[0]) <= 180 && Math.abs(point[1]) <= 90);
    for (const [axis, value] of point.entries()) {
      const current = Math.round(value * 100000);
      const diff = current - previous[axis];
      previous[axis] = current;
      let n = diff < 0 ? -diff * 2 - 1 : diff * 2;
      while (n >= 32) {
        path += String.fromCharCode(95 + (n & 31));
        n >>>= 5;
      }
      path += String.fromCharCode(63 + n);
    }
  }
  return path;
}

test('railSections caches the decoded lines and all coordinate pairs', () => {
  const list = railSections();
  assert.strictEqual(railSections(), list);
  const [lines, sections] = JSON.parse(packed);
  assert.equal(list.length, sections.length);
  for (const [i, section] of list.entries()) {
    const [index, path] = sections[i];
    assert.deepEqual([section.operator, section.line], lines[index]);
    assert.equal(encode(section.coordinates), path);
  }
});
