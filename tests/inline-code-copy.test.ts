import assert from 'node:assert/strict';
import { resolve } from 'node:path';
import { test } from 'vitest';
import { externalClientBundle } from '../tools/client-build.js';

// Exercise the actual build plugin so the shipped declaration cannot drift from
// this guard the way it did when the chip was an inline-flex box.
async function markdownCss(): Promise<string> {
  const configs = externalClientBundle('dsh-better-display', [], {
    clientEntry: 'src/client/index.tsx'
  });
  const client = configs.find(config => config.name === 'dsh-better-display/client');
  const plugin = client?.plugins.find(entry => entry.name === 'dshx-css-modules-inline');
  assert.ok(plugin);
  const source = await plugin.load.call(
    {},
    `\0dshx-css-module:${resolve('src/client/markdown/MarkdownText.module.css')}.mjs`
  );
  const literal = /^const css = (.+);$/m.exec(source)?.[1];
  assert.ok(literal, 'the build emits an inline CSS string');
  const css: unknown = JSON.parse(literal);
  assert.equal(typeof css, 'string');
  if (typeof css !== 'string') throw new Error('Expected CSS text');
  return css;
}

function inlineCodeRule(css: string): string {
  const rule = /[^{}]*:not\(pre\)>code\{([^}]*)\}/.exec(css)?.[1];
  assert.ok(rule, 'the built sheet still styles inline code');
  return rule;
}

test('built inline code is not a flex container', async () => {
  const declarations = inlineCodeRule(await markdownCss());
  // The reader's motion seam wraps code text in one span. A span inside a flex
  // container is a flex item, and Chromium blockifies flex items — its copy
  // serializer then wrote a line break before and after every code token.
  assert.doesNotMatch(declarations, /display:inline-flex/);
  assert.doesNotMatch(declarations, /align-items:/);
  assert.match(declarations, /display:inline-block/);
});

test('built inline code keeps the chip on one line and its paint', async () => {
  const declarations = inlineCodeRule(await markdownCss());
  assert.match(declarations, /white-space:nowrap/);
  for (const kept of [
    'font:var(--dsw-font-markdown-code)',
    'background-color:var(--dsw-alias-markdown-inline-code)',
    'border-radius:6px',
    'padding:0 5px'
  ]) {
    assert.ok(declarations.includes(kept), `kept: ${kept}`);
  }
});
