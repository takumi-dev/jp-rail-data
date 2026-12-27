import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync, writeFileSync } from 'node:fs';
import { packed } from '../snapshot.js';

const args = process.argv.slice(2);
assert.ok(!args.length || (args.length === 1 && args[0] === '--dry-run'), 'Usage: npm run data:update [-- --dry-run]');
const read = path => readFileSync(path, 'utf8');
const notice = read('NOTICE.md');
const edition = notice.match(/^MLIT (N02-(\d{2})), as of (\d{4}-\d{2}-\d{2})\./m);
assert.ok(edition, 'Check the MLIT edition and date in NOTICE.md');
const [, code, yy, date] = edition;
const year = 2000 + Number(yy);
assert.ok(notice.includes(year + '年度版') && notice.includes(code + '_GML.zip SHA-256 '), 'Inconsistent edition in NOTICE.md');
assert.equal(new Date(date).toISOString().slice(0, 10), date);
const [y, m, day] = date.split('-');
const dateJa = y + '年' + Number(m) + '月' + Number(day) + '日';
const sha = createHash('sha256').update(readFileSync('snapshot.js')).digest('hex');
const format = n => n.toLocaleString('en-US');

const [lines, sections] = JSON.parse(packed);
assert.ok(lines.length && sections.length);
let points = 0;
for (const [index, path] of sections) {
  assert.ok(Number.isInteger(index) && lines[index]);
  // 文字コードが95未満の文字で、経度または緯度の差分が終わる。
  const count = [...path].filter(c => c.charCodeAt(0) < 95).length;
  assert.ok(count >= 4 && count % 2 === 0 && path.at(-1).charCodeAt(0) < 95);
  points += count / 2;
}
const pairs = lines.length;
const total = sections.length;

// 置換箇所が変わっていたら、どのファイルも書き換える前に止める。
const changes = new Map();
function update(file, rules) {
  const original = read(file);
  let text = original;
  for (const [pattern, value, expected = 1] of rules) {
    assert.equal(text.match(pattern)?.length, expected, file + ' ' + pattern);
    text = text.replace(pattern, String(value));
  }
  if (text !== original) changes.set(file, text);
}

update('test/snapshot.test.mjs', [
  [/(?<=digest\('hex'\), ')[a-f0-9]{64}/g, sha],
  [/(?<=assert\.equal\(lines\.length,)\d+/g, pairs],
  [/(?<=assert\.equal\(sections\.length,)\d+/g, total],
  [/(?<=assert\.equal\(points,)\d+/g, points],
]);

const common = [
  [/\d{4}年（令和\d+年）/g, year + '年（令和' + (year - 2018) + '年）'],
  [/N02-\d{2}(?!\d)/g, code, 5],
  [/(?<=KsjTmplt-N02-)\d{4}/g, year],
  [/(?<=\/\/ => )\d+/g, total],
  [/(?<=`)\d+ \d+(?=`)/g, pairs + ' ' + total],
];
update('README.md', [
  ...common,
  [/\d{4}年\d+月\d+日(?=基準)/g, dateJa],
  [/[\d,]+組・[\d,]+区間・[\d,]+点/g, format(pairs) + '組・' + format(total) + '区間・' + format(points) + '点'],
]);
update('README.en.md', [
  ...common,
  [/(?<=as of )\d{4}-\d{2}-\d{2}/g, date],
  [/[\d,]+(?= operator\/line pairs)/g, format(pairs)],
  [/[\d,]+(?= sections,)/g, format(total)],
  [/[\d,]+(?= points,)/g, format(points)],
]);

console.log({ code, date, sha, pairs, sections: total, points });
if (!changes.size) console.log('Already up to date');
for (const [file, text] of changes) {
  console.log(args.length ? 'Would update' : 'Updating', file);
  if (!args.length) writeFileSync(file, text);
}
