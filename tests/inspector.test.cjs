/* eslint-disable @typescript-eslint/no-require-imports -- The Node test runner loads CommonJS files. */
const { test } = require('node:test');
const assert = require('node:assert/strict');
const { createElement } = require('react');
const { renderToStaticMarkup } = require('react-dom/server');
const load = require('./helpers/load-ts.cjs');

const builder = 'src/app/builder/_builder';
const { default: Sidebar } = load(builder + '/panels/right-sidebar');
const { createBuilderElement } = load(builder + '/state/element-factory');
const { INITIAL_PAGE_SETTINGS } = load(builder + '/state/initial-page-settings');

function render(selectedElement, onStartBlank) {
  return renderToStaticMarkup(createElement(Sidebar, {
    selectedElement, onStartBlank, pageSettings: INITIAL_PAGE_SETTINGS,
  }));
}

// Collect the actual disclosure paths, independent of the CSS module names and icons.
function sectionPaths(html) {
  const stack = [], paths = [];
  for (const [tag, summary] of html.matchAll(/<summary\b[^>]*>(.*?)<\/summary>|<\/details>/gs)) {
    if (tag === '</details>') stack.pop();
    else {
      stack.push(summary.replace(/<[^>]+>/g, '').replaceAll('&amp;', '&'));
      paths.push(stack.join(' / '));
    }
  }
  return paths;
}

test('Image keeps caption typography and the link under Content, including for an empty image', () => {
  const image = createBuilderElement('image');
  const paths = ['Content', 'Content / Typography', 'Content / Image link',
    'Size & position', 'Spacing', 'Borders & effects'];
  const empty = render(image);
  assert.deepEqual(sectionPaths(empty), paths);
  const natural = render({ ...image, styles: { imageWidth: 'auto' } });
  assert.match(natural, /aria-label="Width: Natural"/);
  assert.doesNotMatch(empty, /Border thickness|Open in new tab/);
  const linked = render({ ...image, link: 'https://example.com', styles: { borderStyle: 'solid' } });
  assert.deepEqual(sectionPaths(linked), paths);
  assert.match(linked, /Border thickness/);
  assert.match(linked, /Open in new tab/);
  assert.match(linked, /Link label/);
  assert.doesNotMatch(render({ ...image, link: 'https://example.com', alt: 'Photo' }), /Link label/);
});

test('Text includes layout and color in Typography and keeps a plain border', () => {
  const html = render(createBuilderElement('paragraph'));
  assert.deepEqual(sectionPaths(html), ['Typography', 'Spacing', 'Border']);
  assert.match(html.split('</details>')[0], /Line height.*Text alignment.*Choose text color/s);
  assert.doesNotMatch(html, /Corner radius|Hover effect/);
});

test('Page only offers reset when the action is available', () => {
  assert.deepEqual(sectionPaths(render(null, () => {})), ['Title & reset', 'Layout', 'Fonts & colors']);
  assert.deepEqual(sectionPaths(render(null)), ['Page title', 'Layout', 'Fonts & colors']);
  assert.doesNotMatch(render(null), /Start blank/);
});

test('shared block controls initialize missing borders and preserve customized values', () => {
  const { createStyleControls } = load(builder + '/panels/right-sidebar/style-controls');
  const { DEFAULT_TEXT_BORDER_COLOR } = load('src/lib/text-presentation');
  for (const type of ['image', 'paragraph']) {
    const block = createBuilderElement(type);
    let saved;
    const update = (id, { styles }) => {
      assert.equal(id, block.id);
      saved = styles;
    };
    createStyleControls(block, update).handleStyleChange('borderStyle', 'solid');
    assert.deepEqual(saved, { ...block.styles, borderStyle: 'solid', borderWidth: '1', borderColor: DEFAULT_TEXT_BORDER_COLOR });
    const custom = { ...saved, borderWidth: '4', borderColor: '#aabbcc' };
    createStyleControls({ ...block, styles: custom }, update).handleStyleChange('borderStyle', 'dashed');
    assert.deepEqual(saved, { ...custom, borderStyle: 'dashed' });
  }
});
