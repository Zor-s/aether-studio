/* eslint-disable @typescript-eslint/no-require-imports -- The Node test runner loads CommonJS files. */
const { test } = require('node:test');
const assert = require('node:assert/strict');
const { createElement } = require('react');
const { renderToStaticMarkup } = require('react-dom/server');
const load = require('./helpers/load-ts.cjs');

const builder = 'src/app/builder/_builder';
const { InspectorLayoutContext } = load(builder + '/panels/right-sidebar/use-inspector-layout');
const { default: Sidebar } = load(builder + '/panels/right-sidebar');
const { BUILDER_BLOCKS, createBuilderElement } = load(builder + '/state/element-factory');
const { INITIAL_PAGE_SETTINGS } = load(builder + '/state/initial-page-settings');

function render(selectedElement, onStartBlank, elements = [], layout = {}) {
  return renderToStaticMarkup(createElement(InspectorLayoutContext, {value:layout}, createElement(Sidebar, {
    selectedElement, onStartBlank, elements, pageSettings: INITIAL_PAGE_SETTINGS,
  })));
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

test('Button nests shared typography under its label and keeps link and layout choices independent', () => {
  const button = createBuilderElement('button');
  const html = render(button);
  assert.deepEqual(sectionPaths(html), ['Label & link', 'Label & link / Typography', 'Size & position',
    'Spacing', 'Fill, border & effects']);
  assert.match(html, /Button position/);
  assert.doesNotMatch(html, /Open in new tab|Edit text on canvas|Text type/);
  const linked = render({...button,link:'/work',styles:{...button.styles,buttonWidth:'full'}});
  assert.match(linked, /Open in new tab/);
  assert.doesNotMatch(linked, /Button position|Link label/);
});

test('Container only shows controls for its current layout, retaining shared appearance and size', () => {
  const container = createBuilderElement('container');
  const children = ['paragraph', 'button'].map(type => ({ ...createBuilderElement(type), parentId: container.id }));
  const inspect = direction => render({ ...container, styles: { ...container.styles, direction, columns: '3', wrap: 'wrap' } },
    undefined, children, { canAlign:true, canDistribute:true });
  const stack = inspect('column');
  assert.deepEqual(sectionPaths(stack), ['Layout', 'Size', 'Spacing', 'Background', 'Border', 'Effects']);
  assert.match(stack, /Layout mode: Vertical stack.*Distribution: Top.*Alignment.*Gap.*Min width.*Max width.*Min height.*Max height/s);
  assert.doesNotMatch(stack, /Edit text on canvas|Typography|Columns:|Wrap:|When narrow:|Background image position/);
  const row = inspect('row');
  assert.match(row, /Wrap: Wrap to new rows.*Distribution: Left.*When narrow: Stack vertically/s);
  assert.doesNotMatch(row, /Columns:/);
  const grid = inspect('grid');
  assert.match(grid, /Columns: 3.*Child alignment.*Gap.*When narrow/s);
  assert.doesNotMatch(grid, /Wrap:|Distribution:/);
  const free = inspect('free');
  assert.match(free, /Layout mode: Free positioning.*When narrow.*Min height: 300 px/s);
  assert.doesNotMatch(free, /Wrap:|Distribution:|Child alignment:|Columns:|Gap:/);
  const fixed = render({ ...container, styles: { direction: 'free', containerHeight: '150px' } });
  assert.match(fixed, /Min height: Auto/);
});

test('Container renders custom sizes, legacy choices and dependent image controls', () => {
  const container = createBuilderElement('container');
  const styles = {
    containerWidth: '67%', minWidth: '120px', widthMode: 'boxed-md', minHeight: 'screen', maxHeight: '1800px',
    backgroundImage: 'https://example.com/photo.jpg', backgroundSize: 'contain', backgroundPosition: 'right',
    backgroundRepeat: 'repeat', shadow: 'md', opacity: '0',
  };
  const html = render({ ...container, styles });
  assert.match(html, /Width: Percentage.*Width \(%\).*value="67".*Min width \(px\).*value="120".*Max width: 448 px/s);
  assert.match(html, /Min height: Screen.*Max height \(px\).*value="1800"/s);
  assert.match(html, /Background image size: Contain.*Background image position: Right.*Repeat.*checked/s);
  assert.match(html, /Shadow: Medium.*Opacity \(%\).*value="0"/s);
});

test('Free position follows the immediate parent for every block and counts only its siblings', () => {
  const parent = createBuilderElement('container');
  parent.styles.direction = 'free';
  const sibling = { ...createBuilderElement('button'), parentId: parent.id };
  const unrelated = createBuilderElement('paragraph');
  for (const { type } of BUILDER_BLOCKS) {
    const child = { ...createBuilderElement(type), parentId: parent.id };
    const elements = [parent, sibling, unrelated, child];
    const html = render(child, undefined, elements);
    assert.equal(sectionPaths(html)[0], 'Free position');
    assert.match(html, /Horizontal position \(%\).*value="100".*Vertical position \(%\).*value="0".*Free width \(%\).*value="50"/s);
    child.styles.freeWidth = '34';
    assert.match(render(child, undefined, elements), /Free width \(%\).*value="34"/s);
    const stacked = { ...parent, styles: { direction: 'column' } };
    assert.doesNotMatch(render(child, undefined, [stacked, child]), /Free position/);
  }
});

test('every registered block uses the same distinct icon in the gallery, inspector and Layers', () => {
  const Gallery = load(builder + '/panels/left-sidebar').default;
  const Layers = load(builder + '/panels/component-tree').default;
  const BlockIcon = load('src/components/icons/block-icon').default;
  const gallery = renderToStaticMarkup(createElement(Gallery, { onAddBlock() {} }));
  const artwork = new Set();
  for (const { type } of BUILDER_BLOCKS) {
    const element = createBuilderElement(type);
    const layers = renderToStaticMarkup(createElement(Layers, { canvasElements: [element] }));
    const icon = renderToStaticMarkup(createElement(BlockIcon, { type }));
    const shapes = icon.match(/<svg[^>]*>(.*)<\/svg>/s)[1];
    artwork.add(shapes);
    for (const html of [gallery, layers, render(element)]) assert.ok(html.includes(shapes), type);
  }
  assert.equal(artwork.size, BUILDER_BLOCKS.length);
});

test('row alignment and distribution depend on room in each axis, even with wrap and right distribution', () => {
  const row = createBuilderElement('container');
  Object.assign(row.styles, { direction:'row', wrap:'wrap', justify:'end', alignItems:'center' });
  const children = ['paragraph','button'].map(type => ({ ...createBuilderElement(type), parentId: row.id }));
  const inspect = layout => render(row, undefined, [row, ...children], layout);
  const tight = inspect({ canAlign:false, canDistribute:true });
  assert.match(tight, /Wrap: Wrap to new rows.*Distribution: Right.*Gap:/s);
  assert.doesNotMatch(tight, /Child alignment/);
  const tall = inspect({ canAlign:true, canDistribute:false });
  assert.match(tall, /Child alignment: Center/);
  assert.doesNotMatch(tall, /Distribution:/);
  const stacked = inspect({ stacked:true, canAlign:true, canDistribute:true });
  assert.match(stacked, /Distribution: Bottom.*Child alignment: Center/s);
  assert.doesNotMatch(stacked, /Wrap:/);
  assert.match(inspect({canAlign:true, canDistribute:true}), /Distribution: Right.*Child alignment: Center/s);
});

test('spacing counts direct siblings and empty layouts retain their mode controls', () => {
  const outer = createBuilderElement('container');
  outer.styles.direction = 'row';
  const nested = {...createBuilderElement('container'), parentId:outer.id};
  const child = {...createBuilderElement('paragraph'), parentId:nested.id};
  const tree = [outer,nested,child];
  assert.doesNotMatch(render(null, undefined, tree), /Block gap/);
  assert.match(render(null, undefined, [...tree,createBuilderElement('button')]), /Block gap/);
  assert.doesNotMatch(render(outer, undefined, tree), /Gap:|Wrap:/);
  const empty = render(outer, undefined, [outer]);
  assert.doesNotMatch(empty, /Distribution:|Child alignment|Gap:|Wrap:/);
  assert.match(empty, /Layout mode: Horizontal row.*When narrow/s);
});

test('Free child size and placement follow the active parent as the layout stacks', () => {
  const parent = createBuilderElement('container');
  parent.styles.direction = 'free';
  const child = {...createBuilderElement('container'), parentId:parent.id,
    styles:{ freeX:'70', freeWidth:'100', containerWidth:'43%', minWidth:'120px', widthMode:'boxed-lg' }};
  const inspect = layout => render(child, undefined, [parent,child], layout);
  const free = inspect({freeParent:true,canMoveVertically:false});
  assert.doesNotMatch(free, /Horizontal position|Vertical position|Min width|Max width|Width: Percentage/);
  assert.match(free, /Free width.*Height: Auto/s);
  const stacked = inspect({freeParent:false});
  assert.doesNotMatch(stacked, /Free position/);
  assert.match(stacked, /Width: Percentage.*value="43".*Min width.*Max width: 512 px/s);
  child.styles.freeWidth='80';
  assert.match(inspect({freeParent:true}), /Horizontal position.*value="70"/s);
});

test('full image widths hide media alignment without losing caption alignment or image fit', () => {
  const image = {...createBuilderElement('image'),caption:'View',captionTypography:{align:'center'}};
  const inspect = imageWidth => render({...image, styles:{imageWidth,aspectRatio:'1/1',align:'right'}});
  for (const width of [undefined,'full','100%','100.0%']) {
    const full = inspect(width);
    assert.doesNotMatch(full, /Image alignment/);
    assert.match(full, /Text alignment.*Image fit:/s);
  }
  for (const width of ['auto','1/2','99.5%']) assert.match(inspect(width), /Image alignment.*title="Right"[^>]*aria-pressed="true"/s);
});

test('button placement and label alignment are independent of text block alignment', () => {
  const button = createBuilderElement('button');
  assert.doesNotMatch(render(button), /Text alignment/);
  assert.match(render(button,undefined,[],{canAlignButtonLabel:true}), /Text alignment/);
  assert.doesNotMatch(render(button,undefined,[],{canPositionButton:false}), /Button position/);
  button.styles.buttonWidth='full';
  assert.match(render(button), /Text alignment/);
  assert.doesNotMatch(render(button), /Button position/);
  const text = createBuilderElement('paragraph');
  assert.doesNotMatch(render(text,undefined,[],{canAlignText:false}), /Text alignment/);
  assert.match(render(text,undefined,[],{canAlignText:true}), /Text alignment/);
});

test('cover hides repeat, keeping the stored repeat choice for other sizing modes', () => {
  const container = createBuilderElement('container');
  const inspect = backgroundSize => render({...container,styles:{
    backgroundImage:'https://example.org/photo.jpg',backgroundRepeat:'repeat',backgroundSize,
  }});
  assert.doesNotMatch(inspect('cover'), /Repeat/);
  assert.doesNotMatch(inspect(undefined), /Repeat/);
  assert.match(inspect('contain'), /Repeat.*checked/s);
  assert.match(inspect('auto'), /Repeat.*checked/s);
});

test('the available space calculation compares children within each wrapped line', () => {
  const { getLayoutSpace } = load(builder + '/panels/right-sidebar/option-visibility');
  const box = (left, width, height, stretched = false) => ({left, width, height, stretched});
  const row = (height, ...boxes) => getLayoutSpace(false, 200, height, 10, boxes);
  const short = box(0,95,24), second = box(105,95,24);
  const tight = {canAlign:false, canDistribute:false};
  assert.deepEqual(row(24, short, second), tight);
  assert.deepEqual(row(54,short,second,box(0,200,20)), tight);
  assert.deepEqual(row(54,short,second,box(100,100,20)), {canAlign:false,canDistribute:true});
  assert.equal(row(48,short,second).canAlign, true);
  assert.equal(row(48,short,box(105,95,48)).canAlign, true);
  assert.equal(row(48,box(0,95,48,true),box(105,95,48)).canAlign, true);
  assert.deepEqual(getLayoutSpace(true,200,58,10,[box(0,200,24),box(0,200,24)]),tight);
  assert.deepEqual(getLayoutSpace(true,200,90,10,[short,second]),{canAlign:true,canDistribute:true});
});

// Test a new block without registering a production block type or supplying visibility flags.
const panel = builder + '/panels/right-sidebar/';
const { default: BlockSettingsPanel } = load(panel + 'block-settings-panel');
const section = name => load(panel + 'sections/' + name).default;

function renderCard(element, sections, layout = {}, others = []) {
  return renderToStaticMarkup(createElement(InspectorLayoutContext, { value: layout },
    createElement(BlockSettingsPanel, {
      element, elements: [element, ...others], pageSettings: INITIAL_PAGE_SETTINGS,
      onUpdate() { assert.fail('Visibility must not write to the document'); },
    }, ...sections)));
}

test('a future card inherits layout and sizing rules even inside a new kind of Free parent', () => {
  const parent = { ...createBuilderElement('container'), type: 'frame', styles: { direction: 'free' } };
  const card = { ...createBuilderElement('paragraph'), type: 'card', parentId: parent.id,
    styles: { direction: 'row', wrap: 'wrap', alignItems: 'center', containerWidth: '62%', freeWidth: '100' } };
  const children = ['paragraph', 'image'].map(type => ({ ...createBuilderElement(type), parentId: card.id }));
  const inspect = layout => renderCard(card, [
    createElement(section('container-layout-section')), createElement(section('size-section')),
  ], layout, [parent, ...children]);
  const tight = inspect({ canAlign: false, canDistribute: true });
  assert.match(tight, /Free width.*Wrap: Wrap to new rows.*Distribution: Left.*Gap:/s);
  assert.doesNotMatch(tight, /Horizontal position|Child alignment|Min width|Max width/);
  const roomy = inspect({ freeParent: false, canAlign: true, canDistribute: false });
  assert.match(roomy, /Child alignment: Center.*Width: Percentage.*value="62".*Min width/s);
  assert.doesNotMatch(roomy, /Free position|Distribution:/);
  assert.doesNotMatch(inspect({ stacked: true }), /Wrap:/);
});

test('a future card inherits independent label, caption and media placement rules', () => {
  const card = { ...createBuilderElement('paragraph'), type: 'card', captionTypography: { align: 'right' } };
  const Typography = section('typography-section');
  const inspect = (styles, layout) => renderCard({ ...card, styles }, [
    createElement(Typography, { source: 'button' }),
    createElement(section('button-layout-section')),
    createElement(Typography, { source: 'caption' }),
    createElement(section('image-layout-section')),
  ], layout);
  const fitted = inspect({ buttonWidth: 'auto', imageWidth: 'full' }, { canAlignText: true, canAlignButtonLabel: false });
  assert.equal(fitted.match(/Text alignment/g).length, 1);
  assert.match(fitted, /Button position.*Text alignment.*title="Right"[^>]*aria-pressed="true"/s);
  assert.doesNotMatch(fitted, /Image alignment|Image fit:|Width percentage/);
  const full = inspect({ buttonWidth: 'full', imageWidth: '45%', aspectRatio: '1/1' }, { canAlignText: false });
  assert.equal(full.match(/Text alignment/g).length, 2);
  assert.doesNotMatch(full, /Button position/);
  assert.match(full, /Width percentage.*Image alignment.*Image fit:/s);
  const natural = inspect({ imageWidth: 'auto' }, { canPositionImage: false, canPositionButton: false });
  assert.doesNotMatch(natural, /Image alignment|Button position/);
});

test('a future card inherits text, link, border, spacing and background dependencies', () => {
  const card = { ...createBuilderElement('paragraph'), type: 'card', link: '/projects' };
  const inspect = (styles, name, layout) => renderCard({ ...card, styles }, [
    createElement(section('typography-section'), null, createElement(section('text-type-field'))),
    createElement(section('link-fields'), { accessibleName: name }),
    createElement(section('border-section')),
    createElement(section('spacing-section')),
    createElement(section('background-section')),
  ], layout);
  const backgroundImage = 'https://example.org/photo.jpg';
  const hidden = inspect({ backgroundImage, backgroundSize: 'cover', borderStyle: 'none', padding: 'all space-md' },
    'Project', { canAlignText: false, canAlignButtonLabel: true });
  assert.match(hidden, /Open in new tab.*Padding, all sides/s);
  assert.doesNotMatch(hidden, /Use type defaults|Text alignment|Link label|Border thickness|Padding, top|Repeat/);
  const visible = inspect({ backgroundImage, backgroundSize: 'contain', fontSize: 'text-lg', borderStyle: 'solid',
    padding: 'sides space-xs space-sm space-md space-lg' }, '  ', { canAlignText: true });
  assert.match(visible, /Use type defaults.*Text alignment.*Link label.*Border thickness.*Padding, top.*Repeat/s);
});

const { readElements, readSettings } = load(builder + '/persistence/draft-validation');
const { getStyleProps } = load('src/lib/styles/style-utils');
const { getCanvasBoxStyles } = load(builder + '/canvas/use-container-layout');
const CanvasImage = load(builder + '/canvas/canvas-image').default;
const CanvasButton = load(builder + '/canvas/canvas-button').default;
function renderContent(Component, element) {
  return renderToStaticMarkup(createElement(Component, { element, themePalette: INITIAL_PAGE_SETTINGS.themePalette }));
}

test('recovered border thickness, margin controls and canvas geometry agree for every registered block', () => {
  for (const { type } of BUILDER_BLOCKS) {
    const layout = type === 'button' || type === 'container';
    const [block] = readElements([{ ...createBuilderElement(type), styles: { borderStyle: 'solid', margin: 'space-md' } }]);
    const original = structuredClone(block);
    const html = render(block);
    const width = layout ? '0' : '1';
    assert.equal(html.match(/aria-label="Border thickness"[^>]*value="([^"]+)"/)[1], width);
    if (type === 'image') assert.match(renderContent(CanvasImage, block), /border-width:1px/);
    else assert.equal(getStyleProps(block).borderWidth, width + 'px');
    if (layout) assert.match(html, /Margin, top: 16 px.*Margin, right: 0 px.*Margin, bottom: 16 px.*Margin, left: 0 px/s);
    else assert.match(html, /Margin, all sides: 16 px/);
    assert.equal(getCanvasBoxStyles(block).margin, layout ? '1rem 0 1rem 0' : '1rem 1rem 1rem 1rem');
    assert.deepEqual(block, original);
    const explicit = { ...block, styles: { ...block.styles, margin: 'all space-md', borderWidth: '4' } };
    assert.match(render(explicit), /Margin, all sides: 16 px.*Border thickness"[^>]*value="4"/s);
    assert.equal(getCanvasBoxStyles(explicit).margin, '1rem 1rem 1rem 1rem');
    assert.equal(getStyleProps(explicit).borderWidth, '4px');
  }
});

test('new borders start at 1 px and changing only a legacy color preserves the rendered width', () => {
  const { createStyleControls } = load(panel + 'style-controls');
  for (const { type } of BUILDER_BLOCKS) {
    const element = createBuilderElement(type);
    let updated;
    const change = (key, value) => createStyleControls(element, (_, patch) => { updated = { ...element, ...patch }; })
      .handleStyleChange(key, value);
    change('borderStyle', 'solid');
    assert.equal(getStyleProps(updated).borderWidth, '1px');
    element.styles = { borderStyle: 'solid' };
    change('borderColor', '#abcdef');
    assert.equal(getStyleProps(updated).borderWidth, getStyleProps(element).borderWidth);
  }
});

test('button position supplies the missing label alignment and explicit label alignment wins', () => {
  const button = { ...createBuilderElement('button'), styles: { buttonWidth: 'full', buttonAlign: 'right' } };
  assert.match(render(button), /Text alignment.*title="Right"[^>]*aria-pressed="true"/s);
  assert.match(renderContent(CanvasButton, button), /text-align:right/);
  button.styles.align = 'center';
  assert.match(render(button), /Text alignment.*title="Center"[^>]*aria-pressed="true"/s);
  assert.match(renderContent(CanvasButton, button), /text-align:center/);
});

test('image placement, effects, fit and link target follow the same recovered settings', () => {
  const [image] = readElements([{ ...createBuilderElement('image'), src: 'https://example.org/photo.jpg',
    link: '/work', linkTarget: '_blank', imageLinkLabel: 'Portfolio',
    styles: { imageWidth: '40%', align: 'right', aspectRatio: '1/1', objectFit: 'contain',
      imageHover: 'lift', imageShadow: 'lg', loading: 'eager' } }]);
  const html = render(image);
  const canvas = renderContent(CanvasImage, image);
  assert.match(html, /Link label.*Portfolio.*Open in new tab.*checked.*Loading: Eager.*Width percentage.*value="40".*Image fit: Contain.*Shadow: Large.*Hover effect: Lift/s);
  assert.match(canvas, /align-items:flex-end.*width:40%.*hover-lift.*aspect-ratio:1 \/ 1.*box-shadow:.*href="\/work" target="_blank" rel="noopener noreferrer".*aria-label="Portfolio".*loading="eager".*object-fit:contain/s);
  const invalid = { ...image, link: '//invalid', styles: { imageWidth: '212%', aspectRatio: 'constructor',
    imageShadow: 'invalid', imageHover: 'invalid', loading: 'invalid' } };
  assert.match(render(invalid), /Loading: Lazy.*Width: Full.*Aspect ratio: Original.*Shadow: None.*Hover effect: None/s);
  assert.doesNotMatch(render(invalid), /Open in new tab|Width percentage|Image fit:|Image alignment/);
  assert.doesNotMatch(renderContent(CanvasImage, invalid), /href=|aspect-ratio:|object-fit:|hover-lift/);
});

test('legacy fills, implicit Free height and zero opacity follow the active layout without writing overrides', () => {
  const { resolveContainerStyles } = load('src/lib/container-layout');
  const element = { ...createBuilderElement('container'), styles: { direction: 'free', color: '#123456', opacity: '0' } };
  const original = structuredClone(element);
  assert.match(render(element), /Min height: 300 px.*Choose background color.*#123456.*Opacity \(%\).*value="0"/s);
  const css = getStyleProps(element);
  assert.equal(css.backgroundColor, '#123456');
  assert.equal(css.opacity, 0);
  assert.equal(css.minHeight, '300px');
  assert.match(render(element, undefined, [], { stacked: true }), /Stacked at this width.*Min height: Auto/s);
  assert.equal(getStyleProps({ ...element, styles: resolveContainerStyles(element.styles, true) }).minHeight, undefined);
  assert.deepEqual(element, original);
});

test('page controls reflect canvas width, legacy gap, asymmetric padding and palette substitutions', () => {
  const { resolvePageSettings } = load('src/lib/styles/effective-settings');
  const { getPagePaddingCSS } = load('src/lib/spacing');
  const { PAGE_WIDTH_MAP, SPACE_MAP } = load('src/lib/styles/style-maps');
  const elements = [createBuilderElement('button'), createBuilderElement('paragraph')];
  const page = readSettings({ widthMode: 'boxed-lg', padding: 'space-xl', themePalette: { darkSlate: '#223344' } }, INITIAL_PAGE_SETTINGS);
  const inspect = pageSettings => renderToStaticMarkup(createElement(Sidebar, { elements, pageSettings, selectedElement: null }));
  const effective = resolvePageSettings(page);
  assert.equal(PAGE_WIDTH_MAP[effective.widthMode], '1024px');
  assert.equal(SPACE_MAP[effective.gap], '1.5rem');
  assert.equal(getPagePaddingCSS(page.padding), '3rem 2rem');
  assert.match(inspect(page), /Content width: Up to 1,024 px.*Page padding, top: 48 px.*Page padding, right: 32 px.*Block gap: 24 px.*Default text color.*#223344/s);
  assert.match(inspect({ ...page, gap: 'space-3xl' }), /Block gap: 64 px/);
  assert.match(inspect({ ...page, gap: 'unknown' }), /Block gap: 24 px/);
  assert.match(inspect(INITIAL_PAGE_SETTINGS), /Block gap: 16 px/);
});
