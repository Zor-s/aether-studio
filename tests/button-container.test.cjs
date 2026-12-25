/* eslint-disable @typescript-eslint/no-require-imports -- Node test runner */
const { test } = require('node:test');
const assert = require('node:assert/strict');
const { createElement } = require('react');
const { renderToStaticMarkup } = require('react-dom/server');
const load = require('./helpers/load-ts.cjs');
const base = 'src/app/builder/_builder/';
const { createBuilderElement } = load(base + 'state/element-factory');
const { createEditorHistory, editorHistoryReducer: reduce } = load(base + 'state/editor-history');
const { INITIAL_PAGE_SETTINGS: settings } = load(base + 'state/initial-page-settings');
const { readElements } = load(base + 'persistence/draft-validation');
const { makeHistoryRecord, parseHistoryRecord } = load(base + 'persistence/history-persistence');
const { readBlockLink } = load('src/lib/block-link');
const { getStyleProps, getInheritedTypography } = load('src/lib/styles/style-utils');
const block = (type, id, parentId) => ({ ...createBuilderElement(type), id, parentId });
const current = state => state.entries[state.index].elements;

test('adding to containers preserves siblings and prevents cycles, including after recovery', () => {
  let state = createEditorHistory({ elements: [], settings });
  for (const [type,id] of [['container','outer'], ['container','inner'], ['button','link'], ['paragraph','copy']]) {
    state = reduce(state, { type: 'add-block', element: block(type,id) });
  }
  assert.deepEqual(current(state).map(el => el.parentId), [undefined,'outer','inner','inner']);
  assert.equal(reduce(state, {type:'reorder',sourceId:'outer',targetId:'inner',placement:'inside'}),state);
  assert.equal(reduce(state, {type:'add-block', parentId:'link', element:block('image','photo')}),state);
  state = reduce(state, { type:'reorder',sourceId:'link',targetId:'outer',placement:'after' });
  assert.equal(current(state).find(el => el.id === 'link').parentId, undefined);
  const saved = JSON.stringify(makeHistoryRecord(state, 123, 'local'));
  const recovered = parseHistoryRecord(saved, settings).history;
  assert.equal(current(recovered).at(-1).id,'link');
  assert.equal(current(reduce(recovered,{type:'undo'})).find(el=>el.id==='link').parentId,'inner');
});

test('duplicating a group remaps descendants and deleting the original leaves the copy intact', () => {
  let state = createEditorHistory({elements:[
    block('container','root'), block('container','inner','root'), block('button','button','inner'),
    block('image','image','root'),
  ],settings});
  state = reduce(state, {type:'duplicate', id:'root', idSeed:'clone'});
  const clone = state.selectedId;
  state = reduce(state, {type:'delete',id:'root'});
  const copy = readElements(current(state));
  assert.equal(copy.length,4);
  assert.equal(copy[0].id,clone);
  assert.deepEqual(copy.map(item=>item.parentId),[undefined,clone,copy[1].id,clone]);
  assert.equal(current(reduce(state, {type:'undo'})).length,8);
});

test('current container recovery breaks cycles, lifts orphans and ignores retired wrappers', () => {
  const recovered = readElements([
    block('container','a','b'), block('container','b','a'), block('button','c','missing'),
    {...block('container','legacy'),blockVersion:undefined}, block('paragraph','d','legacy'),
  ]);
  assert.deepEqual(recovered.map(el=>[el.id,el.parentId]),[['c',undefined],['d',undefined],['a',undefined],['b','a']]);
});

test('button destinations use the same validation on the canvas and during recovery', () => {
  const Button = load(base+'canvas/canvas-button').default;
  const element = {...block('button','btn'),content:'View work',linkTarget:'_blank'};
  const render = link => renderToStaticMarkup(createElement(Button,{element:{...element,link},themePalette:settings.themePalette}));
  for (const link of ['javascript:alert(1)','//example.com','/\\example.com','https://user:pass@example.com','mailto:']) {
    assert.equal(readBlockLink(link),undefined);
    assert.doesNotMatch(render(link),/href=/);
    assert.equal(readElements([{...element,link}])[0].linkTarget,undefined);
  }
  for (const link of ['/projects','#contact','mailto:me@example.com','tel:1234','https://example.com/work']) {
    const html = render(link);
    assert.ok(html.includes('href="'+link+'"'));
    assert.match(html,/target="_blank" rel="noopener noreferrer"/);
    assert.match(html,/View work/);
  }
});

test('container layout resolves gap, minimum height, radius and inherited foreground', () => {
  const outer = block('container','a');
  Object.assign(outer.styles,{direction:'row',gap:'space-lg',justify:'between',minHeight:'h-300',
    backgroundColor:'#000000',borderRadius:'rounded-lg'});
  const css = getStyleProps(outer,settings.themePalette);
  assert.equal(css.flexDirection,'row');
  assert.equal(css.gap,'1.5rem');
  assert.equal(css.justifyContent,'space-between');
  assert.equal(css.minHeight,'300px');
  assert.equal(css.borderRadius,'0.5rem');
  const text = block('paragraph','b','a');
  assert.equal(getInheritedTypography(text,[outer,text],settings).color,'#ffffff');
});
