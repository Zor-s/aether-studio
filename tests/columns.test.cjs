const { test } = require('node:test');
const assert = require('node:assert/strict');
const load = require('./helpers/load-ts.cjs');
const block = (id, type, parentId) => ({ id, type, parentId, content: id, category: 'layout', styles: {} });

test('legacy column contents keep the page stack defaults in compilation', () => {
  const { compileLayout } = load('src/lib/compiler/compiler.ts');
  const { getStyleClasses } = load('src/lib/compiler/style-utils.ts');
  const elements = [block('grid', 'grid-2'), block('a', 'container', 'grid'), block('b', 'container', 'grid'), block('text', 'paragraph', 'a')];
  const pageGap = 'space-xl';
  const themePalette = { iceBlue: '#fff', skyBlue: '#ccc', cyanActive: '#00f', deepTeal: '#444', darkSlate: '#000' };
  const exported = compileLayout(elements, { themePalette, gap: pageGap });
  assert.match(exported, /<div id="a"[^>]*class="[^"]*flex-col justify-start items-stretch gap-xl/);
  assert.match(getStyleClasses(block('group', 'container'), 'desktop'), /justify-center items-center gap-md/);
});

test('column alignment and spacing overrides still win at the authored device size', () => {
  const { getStyleClasses } = load('src/lib/compiler/style-utils.ts');
  const { generateResponsiveCSS } = load('src/lib/compiler/css-generator.ts');
  const column = block('column', 'container', 'grid');
  column.styles = { justify: 'end', alignItems: 'center', mobile: { alignItems: 'start', gap: 'space-sm' } };
  assert.match(getStyleClasses(column, 'desktop', { isColumn: true, pageGap: 'space-none' }), /justify-end items-center gap-0/);
  assert.match(getStyleClasses(column, 'mobile', { isColumn: true, pageGap: 'space-none' }), /justify-end items-start gap-sm/);
  assert.match(generateResponsiveCSS([column], {}), /#column \{ align-items: flex-start !important; gap: 0.5rem !important; \}/);
});
