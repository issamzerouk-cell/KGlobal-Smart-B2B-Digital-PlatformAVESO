import { readFile } from 'node:fs/promises';
import vm from 'node:vm';

const html = await readFile(new URL('../index.html', import.meta.url), 'utf8');
const scripts = [...html.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script>/gi)]
  .filter(([, attributes, source]) => !/\bsrc\s*=/.test(attributes) && source.trim());

if (scripts.length === 0) {
  throw new Error('No inline application scripts were found in index.html.');
}

scripts.forEach(([, attributes, source], index) => {
  const type = (attributes.match(/\btype\s*=\s*["']([^"']+)["']/i) || [])[1] || 'text/javascript';
  if (!['text/javascript', 'application/javascript', 'module'].includes(type)) return;
  // Syntax-only validation: browser globals are intentionally not executed here.
  new vm.Script(source, { filename: 'index.html:inline-script-' + (index + 1) });
  console.log('✓ inline script ' + (index + 1) + ' parses (' + source.length + ' characters)');
});

console.log('KAVESO inline script syntax checks passed (' + scripts.length + ' scripts).');
