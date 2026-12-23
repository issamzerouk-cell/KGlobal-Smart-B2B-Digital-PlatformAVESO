import { readFile } from 'node:fs/promises';
import vm from 'node:vm';

const html = await readFile(new URL('../index.html', import.meta.url), 'utf8');
const classicScripts = [
  { url: '../public/js/language.js', tag: '<script src="/js/language.js"></script>' },
  { url: '../public/js/directory.js', tag: '<script src="/js/directory.js"></script>' }
];

const positions = classicScripts.map(({ tag }) => html.indexOf(tag));
if (positions.some(position => position < 0) || positions[0] >= positions[1]) {
  throw new Error('KAVESO language and directory scripts must be loaded in order.');
}

for (const [index, entry] of classicScripts.entries()) {
  const source = await readFile(new URL(entry.url, import.meta.url), 'utf8');
  new vm.Script(source, { filename: entry.url });
  console.log('✓ ' + entry.url + ' parses (' + source.length + ' characters)');
}

const inlineApplicationScripts = [...html.matchAll(/<script\\b([^>]*)>([\\s\\S]*?)<\\/script>/gi)]
  .filter(([, attributes, source]) => !/\\bsrc\\s*=/.test(attributes) && source.trim());
if (inlineApplicationScripts.length) {
  throw new Error('Unexpected inline application script remains in index.html.');
}

console.log('KAVESO external application script checks passed (2 scripts, ordered, no inline duplicates).');
