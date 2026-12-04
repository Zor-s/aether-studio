const { test } = require('node:test');
const assert = require('node:assert/strict');
const load = require('./helpers/load-ts.cjs');
const { createEditorHistory, editorHistoryReducer: reduce } = load('src/app/builder/_builder/state/editor-history.ts');
const { getHistoryActionLabel } = load('src/app/builder/_builder/toolbar/history-menu.tsx');
const { appendToast, MAX_VISIBLE_TOASTS } = load('src/app/builder/_builder/toolbar/notifications.ts');
const { createTextElement } = load('src/app/builder/_builder/state/element-factory.ts');
const block = (id, type='paragraph') => ({ id, type, category:'basic', content:id, styles:{} });
const settings = {seoTitle:'Page',seoDescription:'Description',customJs:'',faviconUrl:'',themePalette:{iceBlue:'#fff',skyBlue:'#ccc',cyanActive:'#00f',deepTeal:'#444',darkSlate:'#000'}};
const start = () => createEditorHistory({elements:[block('a')],settings});
const snapshot = state => state.entries[state.index];
const edit = (state, content, time) => reduce(state,{type:'update',id:'a',updates:{content},time});

test('rapid consecutive actions use current state, not a stale render', () => {
  let state=start();
  for(let i=0;i<10;i++) state=reduce(state,{type:'add-text',element:block(`b${i}`)});
  assert.equal(snapshot(state).elements.length,11);
  for(let i=0;i<10;i++) state=reduce(state,{type:'undo'});
  assert.equal(snapshot(state).elements.length,1);
  const boundary=state; assert.equal(reduce(state,{type:'undo'}),boundary);
  for(let i=0;i<10;i++) state=reduce(state,{type:'redo'});
  assert.equal(snapshot(state).elements.length,11);
  assert.equal(reduce(state,{type:'redo'}),state);
});
test('typing groups as one undo action and breaks after a pause or field change', () => {
  let state=edit(start(),'H',1000);state=edit(state,'Hi',1100);state=edit(state,'Hi!',1200);
  assert.equal(state.entries.length,2);
  assert.equal(snapshot(reduce(state,{type:'undo'})).elements[0].content,'a');
  state=edit(state,'Later',3000);assert.equal(state.entries.length,3);
  state=reduce(state,{type:'update',id:'a',updates:{alt:'new'},time:3010});assert.equal(state.entries.length,4);
});
test('color drag groups; discrete layout choices stay separate', () => {
  let state=start();
  state=reduce(state,{type:'update',id:'a',updates:{styles:{color:'#111'}},time:1000});
  state=reduce(state,{type:'update',id:'a',updates:{styles:{color:'#222'}},time:1050});
  assert.equal(state.entries.length,2);
  state=reduce(state,{type:'update',id:'a',updates:{styles:{color:'#222',align:'left'}},time:1100});
  state=reduce(state,{type:'update',id:'a',updates:{styles:{color:'#222',align:'right'}},time:1120});
  assert.equal(state.entries.length,4);
});
test('editing after undo drops the old redo branch and preserves the previous snapshot', () => {
  let state=edit(edit(start(),'first',1000),'second',3000);
  state=reduce(state,{type:'undo'});const before=snapshot(state);
  state=edit(state,'new branch',3010);
  assert.equal(state.entries.length,3);assert.equal(before.elements[0].content,'first');
  assert.equal(reduce(state,{type:'redo'}),state);
  assert.equal(snapshot(state).elements[0].content,'new branch');
});
test('no-op and invalid actions do not create history or clear redo', () => {
  let state=reduce(edit(start(),'new',1000),{type:'undo'});
  for(const action of [{type:'update',id:'a',updates:{content:'a'},time:2000},{type:'delete',id:'missing'},{type:'update',id:'a',updates:{},time:2000},{type:'move',id:'a',direction:'up'},{type:'reorder',sourceId:'a',targetId:'a'},{type:'jump',index:NaN},{type:'jump',index:0.5},{type:'jump',index:999},{type:'settings',updates:{seoTitle:'Page'},time:2000}]) assert.equal(reduce(state,action),state);
});
test('in-session history retains every state beyond the old cap', () => {
  let state=start();for(let i=0;i<500;i++)state=edit(state,String(i),i*1000);
  assert.equal(state.entries.length,501);assert.equal(state.index,500);
  for(let i=0;i<500;i++)state=reduce(state,{type:'undo'});
  assert.equal(state.index,0);assert.equal(snapshot(state).elements[0].content,'a');
});
test('page settings and blocks travel together through undo/redo', () => {
  let state=reduce(start(),{type:'settings',updates:{seoTitle:'New title'},time:1000});
  state=edit(state,'New heading',2000);
  state=reduce(state,{type:'undo'});assert.equal(snapshot(state).settings.seoTitle,'New title');
  state=reduce(state,{type:'undo'});assert.equal(snapshot(state).settings.seoTitle,'Page');
  state=reduce(state,{type:'redo'});assert.equal(snapshot(state).settings.seoTitle,'New title');
});
test('selection follows snapshots and descendant deletion is reversible', () => {
  let state=createEditorHistory({elements:[block('parent','section'),{...block('child'),parentId:'parent'}],settings});
  state=reduce(state,{type:'select',id:'child'});
  state=reduce(state,{type:'delete',id:'parent'});assert.equal(snapshot(state).elements.length,0);assert.equal(state.selectedId,null);
  state=reduce(state,{type:'undo'});assert.equal(snapshot(state).elements.length,2);
  state=reduce(state,{type:'select',id:'child'});state=reduce(state,{type:'redo'});assert.equal(state.selectedId,null);
});
test('remote restore creates one atomic baseline, equivalent restore preserves local undo', () => {
  let state=edit(start(),'local',1000);const old=state;
  state=reduce(state,{type:'restore',elements:JSON.parse(JSON.stringify(snapshot(state).elements)),settings:JSON.parse(JSON.stringify(settings))});assert.equal(state,old);
  state=reduce(state,{type:'restore',elements:[block('remote')],settings:{...settings,seoTitle:'Remote title'}});
  assert.equal(state.entries.length,1);assert.equal(snapshot(state).settings.seoTitle,'Remote title');assert.equal(reduce(state,{type:'undo'}),state);
});
test('deterministic duplicate actions and rapid creation cannot collide', () => {
  const initial=start(), action={type:'duplicate',id:'a',idSeed:'copy-1'};
  assert.deepEqual(reduce(initial,action),reduce(initial,action));
  const ids=new Set(Array.from({length:1000},()=>createTextElement().id));assert.equal(ids.size,1000);
});
test('history labels handle page edits, moves, nested edits, add, and delete', () => {
  const a=[block('a'),block('b','button')];
  assert.equal(getHistoryActionLabel(undefined,a),'Starting page');assert.equal(getHistoryActionLabel(a,a),'Edit page');
  assert.equal(getHistoryActionLabel(a,[...a,block('c','image')]),'Add image');
  assert.equal(getHistoryActionLabel(a,[a[0]]),'Delete button');assert.equal(getHistoryActionLabel(a,[a[1],a[0]]),'Move blocks');
  assert.equal(getHistoryActionLabel(a,[{...a[0],styles:{mobile:{color:'#f00'}}},a[1]]),'Edit text');
});
test('notifications are bounded and duplicates refresh instead of piling up', () => {
  let toasts=[];for(let i=0;i<30;i++)toasts=appendToast(toasts,{id:String(i),message:`Message ${i}`,type:'info'});
  assert.equal(toasts.length,MAX_VISIBLE_TOASTS);
  toasts=appendToast(toasts,{id:'latest',message:'Message 29',type:'info'});
  assert.equal(toasts.length,MAX_VISIBLE_TOASTS);assert.equal(toasts.at(-1).id,'latest');
  assert.equal(toasts.filter(t=>t.message==='Message 29').length,1);
});

test('deleting a grid column removes its subtree, keeps its sibling and grid, and supports undo/redo', () => {
  const elements=[block('grid','grid-2'),{...block('left','container'),parentId:'grid'}, {...block('right','container'),parentId:'grid'}, {...block('text'),parentId:'left'}];
  let state=createEditorHistory({elements,settings});
  state=reduce(state,{type:'select',id:'text'});
  state=reduce(state,{type:'delete',id:'left'});
  assert.deepEqual(snapshot(state).elements.map(el=>el.id),['grid','right']);
  assert.equal(state.selectedId,null);
  state=reduce(state,{type:'undo'});assert.equal(snapshot(state).elements,elements);
  state=reduce(state,{type:'redo'});assert.deepEqual(snapshot(state).elements.map(el=>el.id),['grid','right']);
  state=reduce(state,{type:'delete',id:'right'});assert.deepEqual(snapshot(state).elements.map(el=>el.id),['grid']);
});

test('layers expose delete actions for all text blocks without hovering', () => {
  const React=require('react');
  const {renderToStaticMarkup}=require('react-dom/server');
  const ComponentTree=load('src/app/builder/_builder/panels/component-tree.tsx').default;
  const elements = [block('First text'), block('Second text'), block('Third text'), block('Fourth text')];
  const html=renderToStaticMarkup(React.createElement(ComponentTree,{canvasElements:elements,selectedElementId:null,onSelectElement(){},onRenameElement(){},onDuplicateElement(){},onMoveElement(){},onDeleteElement(){}}));
  for(const name of ['First text','Second text','Third text','Fourth text']) assert.ok(html.includes(`aria-label="Delete ${name}"`));
  assert.equal((html.match(/aria-label="Delete /g)||[]).length,4);
  assert.ok(!html.includes('opacity-0'),'delete controls must be visible without a hover gesture');
});

test('fresh pages retain the focused starter template and restored drafts have an honest label', () => {
  const { INITIAL_ELEMENTS } = load('src/app/builder/_builder/state/element-factory.ts');
  assert.deepEqual(INITIAL_ELEMENTS.map(el=>el.type),['paragraph']);
  assert.ok(INITIAL_ELEMENTS.every(el=>!el.parentId));
  let state=createEditorHistory({elements:INITIAL_ELEMENTS,settings});
  assert.equal(state.startLabel,'Starting page');
  assert.equal(getHistoryActionLabel(undefined,INITIAL_ELEMENTS,state.startLabel),'Starting page');
  state=reduce(state,{type:'restore',elements:[block('saved')],settings});
  assert.equal(state.startLabel,'Saved draft');
  assert.equal(state.entries.length,1);
  assert.equal(getHistoryActionLabel(undefined,snapshot(state).elements,state.startLabel),'Saved draft');
  assert.equal(reduce(state,{type:'undo'}),state);
});
test('Start blank is atomic, undoable, redoable, and an equivalent blank reset is a no-op', () => {
  const blankSettings={...settings,seoTitle:'Untitled page',seoDescription:'',customJs:'',faviconUrl:''};
  let state=createEditorHistory({elements:[block('group','container'),{...block('child'),parentId:'group'}],settings:{...settings,customJs:'old script',seoTitle:'Old page'}});
  state=reduce(state,{type:'select',id:'child'});
  const before=snapshot(state);
  state=reduce(state,{type:'start-blank',settings:blankSettings});
  assert.deepEqual(snapshot(state),{elements:[],settings:blankSettings});
  assert.equal(state.selectedId,null);
  assert.equal(state.entries.length,2);
  assert.equal(getHistoryActionLabel(before.elements,[]),'Clear page');
  assert.equal(reduce(state,{type:'start-blank',settings:JSON.parse(JSON.stringify(blankSettings))}),state);
  const undone=reduce(state,{type:'undo'});
  assert.deepEqual(snapshot(undone),before);
  assert.deepEqual(snapshot(reduce(undone,{type:'redo'})),snapshot(state));
  assert.equal(reduce(undone,{type:'start-blank',settings:blankSettings}).entries.length,2);
});

test('cross-layout drops move whole subtrees as one undoable change and preserve column structure', () => {
  const { dropCanvasBlock } = load('src/app/builder/_builder/state/drag-utils.ts');
  const shape = (id, type, parentId) => ({ id, type, parentId, styles: {}, content: id });
  const source = shape('group', 'container');
  const nested = shape('quote', 'blockquote', source.id);
  const grid = shape('grid', 'grid-2');
  const left = shape('col1', 'container', grid.id);
  const right = shape('col2', 'container', grid.id);
  const text = shape('text', 'paragraph', right.id);
  const elements = [source, nested, grid, left, right, text];
  const initial = createEditorHistory({ elements, settings });
  const action = { type: 'reorder', sourceId: 'group', targetId: 'text', placement: 'before' };
  const dropped = reduce(initial, action);
  const current = dropped.entries[dropped.index].elements;
  assert.equal(dropped.entries.length, 2);
  assert.equal(dropped.selectedId, source.id);
  assert.deepEqual(current.filter(element => element.parentId === right.id).map(element => element.id), ['group', 'text']);
  assert.equal(current.find(element => element.id === nested.id), nested);
  assert.equal(reduce(dropped, { type: 'undo' }).entries[0].elements, elements);
  assert.equal(reduce(reduce(dropped, { type: 'undo' }), { type: 'redo' }).index, 1);
  assert.equal(dropCanvasBlock(elements, 'grid', { targetId: 'col1', placement: 'inside' }), elements);
  assert.equal(dropCanvasBlock(elements, 'quote', { targetId: 'col1', placement: 'after' }), elements);
  assert.equal(dropCanvasBlock(elements, 'col1', { targetId: 'group', placement: 'after' }), elements);
  assert.deepEqual(dropCanvasBlock(current, 'group', { targetId: 'grid', placement: 'after' }).filter(element => !element.parentId).map(element => element.id), ['grid', 'group']);
});

test('add text inserts after selection and rejects old block types and duplicate IDs', () => {
  const initial = createEditorHistory({ elements: [block('first'), block('last')], settings });
  const selected = reduce(initial, { type: 'select', id: 'first' });
  for (const rejected of [block('image', 'image'), block('first'), { ...block('nested'), parentId: 'first' }]) {
    assert.equal(reduce(selected, { type: 'add-text', element: rejected }), selected);
  }
  const added = reduce(selected, { type: 'add-text', element: block('new') });
  assert.deepEqual(snapshot(added).elements.map(element => element.id), ['first', 'new', 'last']);
  assert.equal(added.selectedId, 'new');
  assert.equal(snapshot(reduce(added, { type: 'undo' })), snapshot(initial));
});

test('inline text saves are separate undo steps and stale edits cannot replace newer text', () => {
  const initial = createEditorHistory({ elements: [block('text')], settings });
  const saved = reduce(initial, { type: 'edit-text', id: 'text', original: 'text', content: 'First\nline' });
  const edited = reduce(saved, { type: 'edit-text', id: 'text', original: 'First\nline', content: 'Second' });
  assert.equal(edited.entries.length, 3);
  assert.equal(snapshot(reduce(edited, { type: 'undo' })).elements[0].content, 'First\nline');
  assert.equal(reduce(edited, { type: 'edit-text', id: 'text', original: 'text', content: 'Stale' }), edited);
  assert.equal(reduce(edited, { type: 'edit-text', id: 'text', original: 'Second', content: 'Second' }), edited);
  const textMarks = [{ kind: 'bold', start: 0, end: 6 }];
  const formatted = reduce(edited, { type: 'edit-text', id: 'text', original: 'Second', content: 'Second', textMarks });
  assert.deepEqual(formatted.entries[formatted.index].elements[0].textMarks, textMarks);
  assert.equal(reduce(formatted, { type: 'edit-text', id: 'text', original: 'Second', content: 'Stale' }), formatted);
  assert.equal(reduce(formatted, { type: 'undo' }).entries[formatted.index - 1].elements[0].textMarks, undefined);
});
