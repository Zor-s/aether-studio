/* eslint-disable @typescript-eslint/no-require-imports -- Node test runner */
const { test } = require('node:test');
const assert = require('node:assert/strict');
const load = require('./helpers/load-ts.cjs');
const base = 'src/app/builder/_builder/';
const { createBuilderElement } = load(base + 'state/element-factory');
const { readElements } = load(base + 'persistence/draft-validation');
const { getStyleProps } = load('src/lib/styles/style-utils');
const { getFreePosition } = load('src/lib/container-layout');
const { IMAGE_SHADOW_MAP } = load('src/lib/image-block');
const container = styles => ({ ...createBuilderElement('container'), styles });
const recover = styles => readElements([container(styles)])[0];

test('older layouts retain their dimensions, spacing and alignment after recovery', () => {
  const old = recover({
    direction: 'row', gap: 'space-sm', alignItems: 'end', justify: 'between',
    minHeight: 'screen', widthMode: 'boxed-md',
  });
  assert.equal(old.styles.responsive, 'page');
  assert.equal(createBuilderElement('container').styles.responsive, 'stack');
  const css = getStyleProps(old);
  assert.equal(css.display, 'flex');
  assert.equal(css.flexDirection, 'row');
  assert.equal(css.alignItems, 'end');
  assert.equal(css.justifyContent, 'space-between');
  assert.equal(css.gap, '0.5rem');
  assert.equal(css.maxWidth, '448px');
  assert.equal(css.minHeight, 'var(--canvas-viewport-height, 100vh)');
  assert.equal(getStyleProps(recover({})).flexDirection, 'column');
});

test('switching between grid and row retains each layout’s settings', () => {
  for (const columns of ['1', '3', '6']) {
    const grid = recover({ direction: 'grid', columns, wrap: 'wrap', gap: 'space-lg', responsive: 'keep' });
    const css = getStyleProps(grid);
    assert.equal(css.display, 'grid');
    assert.equal(css.gridTemplateColumns.replaceAll(' ', ''), `repeat(${columns},minmax(0,1fr))`);
    assert.equal(css.gap, '1.5rem');
    assert.equal(grid.styles.responsive, 'keep');
    const row = getStyleProps(recover({ ...grid.styles, direction: 'row' }));
    assert.equal(row.flexWrap, 'wrap');
    assert.equal(row.gridTemplateColumns, undefined);
  }
});

test('container dimensions round trip with custom limits and fit content', () => {
  const styles = {
    containerWidth: '75%', containerHeight: '320px', minWidth: '1px',
    widthMode: '900px', minHeight: '220px', maxHeight: '4096px',
  };
  const css = getStyleProps(recover(styles));
  assert.equal(css.width, '75%');
  assert.equal(css.height, '320px');
  assert.equal(css.minWidth, '1px');
  assert.equal(css.maxWidth, '900px');
  assert.equal(css.minHeight, '220px');
  assert.equal(css.maxHeight, '4096px');
  for (const value of ['fit-content', '4096px']) {
    const sized = getStyleProps(recover({ containerWidth: value, containerHeight: value }));
    assert.equal(sized.width, value);
    assert.equal(sized.height, value);
  }
});

test('free coordinates survive nested recovery on all four child types, including zero', () => {
  const parent = container({ direction: 'free', responsive: 'stack' });
  const children = ['paragraph', 'button', 'image', 'container'].map((type, index) => ({
    ...createBuilderElement(type), parentId: parent.id,
    styles: { freeX: '100', freeY: '0', freeWidth: index ? '10' : '100' },
  }));
  const [group, ...rest] = readElements(JSON.parse(JSON.stringify([parent, ...children])));
  assert.equal(group.styles.direction, 'free');
  assert.equal(group.styles.responsive, 'stack');
  assert.equal(rest.length, children.length);
  rest.forEach((child, index) => {
    assert.equal(child.parentId, group.id);
    assert.deepEqual(getFreePosition(child, index), { x: 100, y: 0, width: index ? 10 : 100 });
  });
});

test('invalid position values cannot place a child outside its available travel', () => {
  assert.equal(getFreePosition(container({}), 1).width, 50);
  for (const value of ['-1', '101', 'Infinity', 'NaN', '1px', '']) {
    const element = container({ freeX: value, freeY: value, freeWidth: value });
    for (const child of [element, readElements([element])[0]]) {
      const { x, y, width } = getFreePosition(child, 3);
      assert.ok(x >= 0 && x <= 100 && y >= 0 && y <= 100);
      assert.ok(width >= 10 && width <= 100);
    }
  }
});

test('free layouts reserve room for positioning and respect an explicit height', () => {
  const free = getStyleProps(recover({ direction: 'free', columns: '6', gap: 'space-xl' }));
  assert.equal(free.display, 'grid');
  assert.equal(free.minHeight, '300px');
  assert.equal(free.gap, 0);
  const fixed = getStyleProps(recover({ direction: 'free', containerHeight: '240px' }));
  assert.equal(fixed.height, '240px');
  assert.equal(fixed.minHeight, undefined);
  assert.equal(fixed.overflow, 'auto');
});

test('background image placement, shadow and opacity use the saved values', () => {
  const css = getStyleProps(recover({
    backgroundImage: 'https://example.org/photo (2).jpg', backgroundSize: 'contain',
    backgroundPosition: 'bottom', backgroundRepeat: 'repeat', shadow: 'lg', opacity: '65',
  }));
  assert.match(css.backgroundImage, /^url\(["']https:\/\/example\.org\/photo%20\(2\)\.jpg["']\)$/);
  assert.equal(css.backgroundSize, 'contain');
  assert.equal(css.backgroundPosition, 'bottom');
  assert.equal(css.backgroundRepeat, 'repeat');
  assert.equal(css.boxShadow, IMAGE_SHADOW_MAP.lg);
  assert.equal(css.opacity, 0.65);
  assert.equal(getStyleProps(recover({ opacity: '0' })).opacity, 0);
});

test('unsafe image URLs are dropped during recovery and never become canvas backgrounds', () => {
  for (const backgroundImage of [
    'http://example.org/image.jpg', '//example.org/image.jpg', 'data:image/png;base64,aaaa',
    'javascript:void(0)', 'https://name:secret@example.org/image.jpg', 'https://',
  ]) {
    const raw = container({ backgroundImage, backgroundColor: '#123456' });
    const [saved] = readElements([raw]);
    assert.equal(saved.styles.backgroundImage, undefined);
    for (const element of [raw, saved]) {
      const css = getStyleProps(element);
      assert.equal(css.backgroundImage, undefined);
      assert.equal(css.backgroundColor, '#123456');
    }
  }
});

test('malformed dimensions and unsupported style tokens are excluded during recovery', () => {
  const invalid = {
    direction: 'sideways', columns: '7', wrap: 'reverse', responsive: 'forced',
    containerWidth: '101%', containerHeight: '50%', minWidth: '0px', maxHeight: '4097px',
    minHeight: '-1px', opacity: '101', shadow: 'constructor',
    backgroundSize: 'invalid', backgroundPosition: '12em', backgroundRepeat: 'round',
  };
  const saved = recover(invalid);
  for (const [key, value] of Object.entries(invalid)) assert.notEqual(saved.styles[key], value, key);
  assert.equal(getStyleProps(saved).flexDirection, 'column');
  assert.deepEqual(getStyleProps(container(invalid)), getStyleProps(saved));
});

test('malformed placement rules are removed from all child types without losing content', () => {
  const parent = container({ direction: 'free' });
  const children = ['paragraph', 'button', 'image', 'container'].map(type => ({
    ...createBuilderElement(type), parentId: parent.id,
    styles: { freeX: '10.5', freeY: '-1', freeWidth: '9', padding: 'all space-sm' },
  }));
  const [, ...recovered] = readElements([parent, ...children]);
  assert.deepEqual(recovered.map(child => child.id), children.map(child => child.id));
  for (const child of recovered) assert.deepEqual(child.styles, { padding: 'all space-sm' });
});

test('Free assigns stable positions once, including when changing paint order or duplicating', () => {
  const { createEditorHistory, editorHistoryReducer: reduce } = load(base + 'state/editor-history');
  const { INITIAL_PAGE_SETTINGS: settings } = load(base + 'state/initial-page-settings');
  const parent = container({ direction: 'row' });
  const children = Array.from({length: 12}, () => ({ ...createBuilderElement('paragraph'), parentId: parent.id }));
  const start = createEditorHistory({elements:[parent,...children], settings});
  const free = reduce(start, {type:'update', id:parent.id, updates:{styles:{direction:'free'}}, time:0});
  const points = state => new Map(state.entries[state.index].elements.slice(1)
    .map(item => [item.id, item.styles.freeX + ',' + item.styles.freeY]));
  assert.equal(new Set(points(free).values()).size, children.length);
  assert.deepEqual(points(reduce(free, {type:'move', id:children[0].id, direction:'down'})), points(free));
  const copy = reduce(free, {type:'duplicate', id:children[0].id, idSeed:'clone'});
  assert.equal(new Set(points(copy).values()).size, children.length + 1);
  assert.deepEqual(points(reduce(copy, {type:'undo'})), points(free));
  assert.deepEqual(reduce(free, {type:'undo'}).entries[0], start.entries[0]);
});
