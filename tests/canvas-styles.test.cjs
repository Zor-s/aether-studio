const { test } = require('node:test');
const assert = require('node:assert/strict');
const load = require('./helpers/load-ts.cjs');
const settings = {seoTitle:'Portfolio',themePalette:{iceBlue:'#d4f0fc',skyBlue:'#89d6fb',cyanActive:'#02a9f7',deepTeal:'#02577a',darkSlate:'#01303f'},backgroundColor:'#fff',textColor:'#111',fontFamily:'Inter',widthMode:'boxed-md',padding:'space-lg',gap:'space-lg'};
const block = (id,type,styles={},parentId) => ({id,type,styles,parentId,content:'Hello',category:type==='grid-2'||type==='container'?'layout':'basic'});

test('starter and new text blocks follow page colors while saved block colors still override them', () => {
  const { INITIAL_ELEMENTS, createBuilderElement } = load('src/app/builder/_builder/state/element-factory.ts');
  const { getInheritedTypography, getStyleProps } = load('src/lib/styles/style-utils.ts');
  const page = { ...settings, textColor: '#6a1957', fontFamily: 'Lora' };
  const textBlocks = [...INITIAL_ELEMENTS, createBuilderElement('paragraph')];

  for (const element of textBlocks) {
    assert.equal(getStyleProps(element, page.themePalette).color, undefined);
    assert.equal(getInheritedTypography(element, textBlocks, page).color, '#6a1957');
  }
  const custom = block('custom', 'paragraph', { color: '#123456' });
  assert.equal(getStyleProps(custom, page.themePalette).color, '#123456');
});

test('starter and new text blocks use body typography and page spacing by default', () => {
  const { INITIAL_ELEMENTS, createBuilderElement } = load('src/app/builder/_builder/state/element-factory.ts');
  const { INITIAL_PAGE_SETTINGS } = load('src/app/builder/_builder/state/initial-page-settings.ts');
  const { readSettings } = load('src/app/builder/_builder/persistence/draft-validation.ts');
  const { getStyleProps } = load('src/lib/styles/style-utils.ts');
  const { getSpacingValues } = load('src/lib/spacing.ts');
  const textBlocks = [...INITIAL_ELEMENTS, createBuilderElement('paragraph')];
  const zeroSides = Array(4).fill('space-none');

  for (const element of textBlocks) {
    const styles = element.styles;
    const css = getStyleProps(element);
    assert.equal(css.fontSize, '1rem');
    assert.equal(css.fontWeight, '400');
    assert.equal(styles.align, 'left');
    assert.equal(styles.borderStyle, undefined);
    assert.deepEqual(getSpacingValues(styles.margin).sides, zeroSides);
    assert.deepEqual(getSpacingValues(styles.padding).sides, zeroSides);
  }


  const { gap, ...partialSettings } = settings;
  assert.equal(readSettings(partialSettings, INITIAL_PAGE_SETTINGS).gap, gap);
  assert.equal(readSettings({ gap: 'space-none' }, INITIAL_PAGE_SETTINGS).gap, 'space-none');

});

test('changing an older starter paragraph applies the heading preset while preserving unrelated settings', () => {
  const { getStyleProps } = load('src/lib/styles/style-utils.ts');
  const { changeTextRole, clearTextTypeOverrides, hasTextTypeOverrides } = load('src/lib/text-presentation.ts');
  const { createEditorHistory, editorHistoryReducer } = load('src/app/builder/_builder/state/editor-history.ts');
  const old = { ...block('old', 'paragraph', {
    fontSize: 'text-md', fontWeight: 'font-normal', lineHeight: 'normal', align: 'center', padding: 'space-3xl', color: '#123456',
  }), textMarks: [{ kind: 'bold', start: 0, end: 5 }] };
  const state = createEditorHistory({ elements: [old], settings });
  const updates = changeTextRole(old, 'h1');
  const changed = editorHistoryReducer(state, { type: 'update', id: old.id, updates, time: 0 });
  const heading = changed.entries[changed.index].elements[0];
  assert.equal(heading.textRole, 'h1');
  assert.equal(getStyleProps(heading).fontSize, '1.875rem');
  assert.equal(getStyleProps(heading).fontWeight, '600');
  assert.equal(getStyleProps(heading).lineHeight, '1.5');
  assert.deepEqual(heading.textMarks, old.textMarks);
  assert.equal(editorHistoryReducer(changed, { type: 'undo' }).entries[0].elements[0], old);

  const earlier = block('earlier', 'paragraph', { fontSize: 'text-sm', fontWeight: 'font-bold' });
  const earlierHeading = { ...earlier, ...changeTextRole(earlier, 'h2') };
  assert.equal(getStyleProps(earlierHeading).fontSize, '1.5rem');
  assert.equal(getStyleProps(earlierHeading).fontWeight, '700');
  const custom = { ...earlier, textRole: 'p' };
  assert.deepEqual(changeTextRole(custom, 'h2'), { textRole: 'h2' });
  assert.equal(changeTextRole(custom, 'p'), undefined);
  assert.equal(changeTextRole(custom, '<invalid>'), undefined);
  assert.equal(hasTextTypeOverrides(heading.styles), true);
  const cleared = { ...heading, styles: clearTextTypeOverrides(heading.styles) };
  assert.equal(hasTextTypeOverrides(cleared.styles), false);
  assert.deepEqual(cleared.styles, {
    align: 'center', padding: 'space-3xl', color: '#123456',
  });
  assert.equal(getStyleProps(cleared).fontSize, '1.875rem');
  assert.equal(getStyleProps(cleared).lineHeight, '1.25');
});

test('inline marks keep their position through text edits and partially removing a link', () => {
  const { moveTextMarks, setSelectionMark, getTextRuns, normalizeTextLink } = load('src/lib/text-marks.ts');
  const link = { kind: 'link', start: 1, end: 5, href: '/work' };
  const bold = { kind: 'bold', start: 1, end: 3 };
  const expanded = moveTextMarks('aaaaaa', 'aaaaaaa', [bold, link], 3);
  assert.deepEqual(expanded, [{ ...bold, end: 4 }, { ...link, end: 6 }]);
  assert.deepEqual(moveTextMarks('😃!', '😄!', [{ kind: 'italic', start: 0, end: 2 }], 2),
    [{ kind: 'italic', start: 0, end: 2 }]);
  const removed = setSelectionMark('aaaaaaa', expanded, { start: 2, end: 5 }, 'link');
  assert.deepEqual(removed, [{ ...bold, end: 4 }, { ...link, end: 2 }, { ...link, start: 5, end: 6 }]);
  assert.equal(getTextRuns('aaaaaaa', removed).map(run => run.text).join(''), 'aaaaaaa');
  assert.equal(normalizeTextLink('java\tscript:ignored'), undefined);
  assert.equal(normalizeTextLink('//example.com'), undefined);
  assert.equal(normalizeTextLink('mailto:hello@example.com'), 'mailto:hello@example.com');
});

test('picker swatches retain exact color when converted for display', () => {
  const { formatColor, parseColor, rgbaToHsva } = load('src/lib/color-utils.ts');
  for (const swatch of ['#ef4444', '#3b82f6', '#01303f']) {
    assert.equal(formatColor(rgbaToHsva(parseColor(swatch)), 'hex'), swatch);
  }
});

test('picker validates typed colors and preserves RGB channels at zero opacity', () => {
  const { formatColor, parseColor, readColorInput, rgbaToHsva } = load('src/lib/color-utils.ts');
  assert.equal(readColorInput(' 3B82F6 '), '#3b82f6');
  assert.equal(readColorInput('rgb(59 130 246 / 50%)'), 'rgb(59 130 246 / 50%)');
  assert.equal(readColorInput('hsl(-120.5deg 70% 50% / .5)'), 'hsl(-120.5deg 70% 50% / .5)');
  for (const input of ['#12345', 'rgb(999, 0, 0)', 'rgba(1, 2, 3, .)', 'rgb(100%, 0, 0)', 'hsl(18, 120%, 50%)']) {
    assert.equal(readColorInput(input), null);
  }
  const transparent = rgbaToHsva(parseColor('#3b82f600'));
  assert.equal(formatColor(transparent, 'hex'), '#3b82f600');
  assert.equal(formatColor({ ...transparent, a: 1 }, 'hex'), '#3b82f6');
  const hsl = formatColor(transparent, 'hsl');
  assert.equal(formatColor(rgbaToHsva(parseColor(hsl)), 'hex'), '#3b82f600');
});

test('linked and individual spacing persist, including legacy asymmetric page padding', () => {
  const { allSides, getPagePaddingCSS, getSpacingValues, hasPageSidePadding, readExplicitSpacing } = load('src/lib/spacing.ts');
  const { readSettings } = load('src/app/builder/_builder/persistence/draft-validation.ts');
  const legacy = getSpacingValues('space-2xl', 'page');
  assert.deepEqual(legacy, { mode: 'sides', sides: ['space-3xl', 'space-2xl', 'space-3xl', 'space-2xl'] });
  assert.equal(getPagePaddingCSS('space-2xl'), '4rem 3rem');
  assert.equal(getPagePaddingCSS(allSides(legacy.sides[0])), '4rem');
  assert.equal(getPagePaddingCSS('constructor'), '2rem 1.5rem');
  assert.equal(readExplicitSpacing('sides space-sm space-none'), null);

  const padding = 'sides space-sm space-none space-xl space-none';
  const draft = readSettings({ ...settings, widthMode: 'full', padding }, settings);
  assert.equal(draft.padding, padding);
  assert.equal(hasPageSidePadding(draft.padding), false);
});


test('one style applies after recovering Text and Image from older drafts', () => {
  const { readElements } = load('src/app/builder/_builder/persistence/draft-validation.ts');
  const { updateElementStyle, collectPageFonts } = load('src/lib/style-scope.ts');
  const text = block('text', 'paragraph', { fontFamily: 'Lora', tablet: { fontFamily: 'Roboto' }, mobile: null });
  const image = { ...block('image', 'image', { imageWidth: '50%', mobile: { imageWidth: '100%' } }),
    category: 'media', src: 'https://example.com/image.png', alt: 'A sample image',
    link: 'https://example.com/work', imageMode: 'url' };
  const [recoveredText, recoveredImage] = readElements([text, image]);
  assert.deepEqual(recoveredText.styles, { fontFamily: 'Lora' });
  assert.deepEqual(recoveredImage.styles, { imageWidth: '50%' });
  assert.equal(recoveredImage.link, image.link);
  assert.deepEqual(collectPageFonts([recoveredText, recoveredImage], settings), ['Inter', 'Lora']);
  assert.deepEqual(updateElementStyle(recoveredImage.styles, 'imageWidth', '65%'), { imageWidth: '65%' });
  assert.equal(readElements([{ ...text, styles: { fontFamily: {} } }]), null);
});

test('canvas images preserve their descriptions and widths and default to lazy loading', () => {
  const React = require('react');
  const { renderToStaticMarkup } = require('react-dom/server');
  const Image = load('src/app/builder/_builder/canvas/canvas-image.tsx').default;
  const element = { ...block('image', 'image', { imageWidth: '45%', aspectRatio: '1/1' }),
    category: 'media', imageMode: 'url', src: 'https://example.com/picture.png', alt: 'A "square"', caption: '<Caption>' };
  const render = (value) => renderToStaticMarkup(React.createElement(Image, { element: value }));
  const html = render(element);
  assert.match(html, /width:45%/);
  assert.match(html, /alt="A &quot;square&quot;"/);
  assert.match(html, /loading="lazy"/);
  assert.match(render({ ...element, styles: { ...element.styles, loading: 'eager' } }), /loading="eager"/);
  assert.match(html, /<figcaption[^>]*font-size:0\.875rem;font-weight:inherit;line-height:1\.4[^>]*>&lt;Caption&gt;<\/figcaption>/);
  assert.doesNotMatch(render({ ...element, alt: '' }), /alt="A /);
  assert.match(render({ ...element, alt: '' }), /alt=""/);
  assert.match(render({ ...element, src: undefined }), /Add an image URL/);
});

test('caption typography uses the Text rules and keeps saved image alignment separate', () => {
  const { readElements } = load('src/app/builder/_builder/persistence/draft-validation.ts');
  const { getStyleProps, getTypographyStyleProps } = load('src/lib/styles/style-utils.ts');
  const { CAPTION_TYPOGRAPHY_DEFAULTS, updateTypographyStyle } = load('src/lib/text-presentation.ts');
  const { collectPageFonts } = load('src/lib/style-scope.ts');
  const original = {
    ...block('image', 'image', { align: 'right', captionAlign: 'center', captionColor: '#89d6fb' }),
    category: 'media', imageMode: 'url', caption: 'Description',
  };
  const [image] = readElements([original]);
  assert.deepEqual(image.styles, { align: 'right' });
  assert.deepEqual(image.captionTypography, { align: 'center', color: '#89d6fb' });

  const captionCSS = (styles) => getTypographyStyleProps(styles, CAPTION_TYPOGRAPHY_DEFAULTS, settings.themePalette);
  assert.equal(captionCSS(image.captionTypography).textAlign, 'center');
  assert.equal(captionCSS(image.captionTypography).color, 'var(--brand-sky-blue)');
  assert.equal(captionCSS(image.captionTypography).fontSize, '0.875rem');
  assert.equal(captionCSS(image.captionTypography).lineHeight, '1.4');

  const selected = {
    ...image.captionTypography, fontFamily: 'Lora', fontSize: 'text-xl', fontWeight: 'font-semibold',
    lineHeight: 'tight', color: '#33445580',
  };
  const text = block('text', 'paragraph', selected);
  const [recovered] = readElements([{ ...original, captionTypography: { ...selected, align: 'invalid' } }]);
  assert.deepEqual(recovered.captionTypography, selected);
  assert.deepEqual(getStyleProps(text, settings.themePalette), {
    minWidth: 0, overflowWrap: 'anywhere', ...captionCSS(recovered.captionTypography),
  });
  assert.equal(captionCSS(recovered.captionTypography).color, '#33445580');
  assert.deepEqual(collectPageFonts([recovered, text], settings), ['Inter', 'Lora']);
  assert.deepEqual(collectPageFonts([{ ...recovered, caption: '' }], settings), ['Inter']);
  assert.equal(captionCSS(updateTypographyStyle(selected, 'color', 'inherit')).color, undefined);
  assert.equal(captionCSS(updateTypographyStyle(selected, 'fontSize', '')).fontSize, '0.875rem');
  assert.equal(selected.color, '#33445580');
  const [malformed] = readElements([{ ...image, captionTypography: { fontFamily: 42, lineHeight: 'missing', align: [] } }]);
  assert.equal(malformed.captionTypography, undefined);
  assert.deepEqual(malformed.styles, image.styles);
});

test('the canvas keeps its scrollbar gutter only when needed', () => {
  const { getPageScrollbarGutter, getPagePaddingCSS } = load('src/lib/spacing.ts');
  const page = { widthMode: 'full', padding: 'sides space-sm space-none space-xl space-none' };
  assert.equal(getPagePaddingCSS(page.padding), '0.5rem 0 2rem 0');
  assert.equal(getPageScrollbarGutter(page), 'auto');
  assert.equal(getPageScrollbarGutter({ ...page, widthMode: 'boxed-md' }), 'stable');
  assert.equal(getPageScrollbarGutter({ ...page, padding: 'space-sm' }), 'stable');
});

test('the toolbar keeps editing actions and omits the removed controls', () => {
  const React = require('react');
  const { renderToStaticMarkup } = require('react-dom/server');
  const Header = load('src/app/builder/_builder/toolbar/header.tsx').default;
  const html = renderToStaticMarkup(React.createElement(Header, { theme: 'light', toolsOpen: false }));
  for (const label of ['Back to projects', 'Tools', 'Editing history', 'Switch to Dark Mode']) {
    assert.ok(html.includes(label), label);
  }
  assert.doesNotMatch(html, /Page viewport|>Desktop<|>Tablet<|>Phone<|>Preview<|>Export</);
});
