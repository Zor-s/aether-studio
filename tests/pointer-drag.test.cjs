/* eslint-disable @typescript-eslint/no-require-imports -- CommonJS test harness for the Node test runner. */
const {test}=require('node:test');
const assert=require('node:assert/strict');
const {createDragHarness:harness,createLayoutHarness}=require('./helpers/drag-dom.cjs');
const load = require('./helpers/load-ts.cjs');

test('a free child follows the grab point, accounts for margins and cannot cross the padded edges', () => {
  const {Box, page, capture} = createLayoutHarness();
  const parent = new Box('group', 'container', page, [10, 20, 444, 244], {
    display: 'grid', gridTemplateColumns: '400px', gridTemplateRows: '200px',
    paddingLeft:'20px', paddingTop:'20px', borderLeftWidth:'2px', borderTopWidth:'2px',
  });
  parent.styles = { direction:'free' };
  parent.dataset.freeLayout = 'true';
  const held = new Box('held', 'paragraph', parent, [42, 52, 180, 80], {
    marginLeft:'10px', marginRight:'10px', marginTop:'10px', marginBottom:'10px',
  });
  new Box('peer', 'paragraph', parent, [142, 102, 180, 80]);
  const geometry = capture(held, 50, 70);
  assert.deepEqual({...geometry.resolve('held', 150, 120).position}, {x:50, y:50});
  assert.equal(geometry.getFreePreview().left, 130);
  assert.equal(geometry.getFreePreview().top, 80);
  page.scrollTop = 20;
  assert.deepEqual({...geometry.resolve('held', 150, 100).position}, {x:50, y:50});
  assert.deepEqual({...geometry.resolve('held', 440, 230).position}, {x:100, y:100});
  assert.deepEqual({...geometry.resolve('held', 15, 10).position}, {x:0, y:0});
  assert.equal(geometry.resolve('held', -1, 10), null);
  assert.equal(geometry.getFreePreview(), undefined);
  delete parent.dataset.freeLayout;
  const stacked = capture(held, 50, 70);
  assert.equal(stacked.resolve('held', 150, 165).placement, 'after');
  assert.equal(stacked.getFreePreview(), undefined);
});

test('dropping from the page onto an occupied free slot uses the new parent width and the grab ratio', () => {
  const {Box, page, capture} = createLayoutHarness();
  const held = new Box('held','paragraph',page,[0,0,600,40]);
  held.styles = {freeWidth:'25'};
  const target = new Box('group','container',page,[100,100,400,240],{
    display:'grid',gridTemplateColumns:'400px',gridTemplateRows:'240px',
  });
  target.styles = {direction:'free'};
  target.dataset.freeLayout = 'true';
  new Box('peer','paragraph',target,[260,210,100,40]);
  const geometry = capture(held, 300, 20);
  const drop = geometry.resolve('held', 300, 220);
  assert.equal(drop.targetId, 'group');
  assert.equal(drop.placement, 'inside');
  assert.deepEqual({...drop.position}, {x:50,y:50});
  assert.equal(geometry.getFreePreview().width, 100);
  assert.equal(geometry.getFreePreview().left, 150);
  assert.equal(geometry.getFreePreview().top, 100);
});

test('a free transfer and each subsequent drag commit once, reject invalid positions and undo atomically', () => {
  const base = 'src/app/builder/_builder/state/';
  const {createEditorHistory, editorHistoryReducer: reduce} = load(base + 'editor-history');
  const {createBuilderElement} = load(base + 'element-factory');
  const {INITIAL_PAGE_SETTINGS: settings} = load(base + 'initial-page-settings');
  const group = {...createBuilderElement('container'), id:'group', styles:{direction:'free'}};
  const child = {...createBuilderElement('button'), id:'held'};
  const start = createEditorHistory({elements:[group, child], settings});
  const drop = position => ({type:'reorder',sourceId:'held',targetId:'group',placement:'inside',position});
  const read = state => state.entries[state.index].elements.find(el => el.id === 'held');
  for (const x of [-1, 101, NaN, 0.5, '2']) assert.equal(reduce(start, drop({x,y:20})), start);
  const entered = reduce(start, drop({x:35,y:0}));
  assert.equal(entered.index, start.index + 1);
  assert.equal(read(entered).parentId, 'group');
  assert.equal(read(entered).styles.freeX, '35');
  assert.equal(read(entered).styles.freeY, '0');
  assert.equal(reduce(entered, drop({x:35,y:0})), entered);
  const moved = reduce(entered, drop({x:80,y:100}));
  assert.equal(moved.index, entered.index + 1);
  assert.equal(read(moved).styles.freeY, '100');
  assert.deepEqual(read(reduce(moved,{type:'undo'})), read(entered));
  assert.deepEqual(read(reduce(entered,{type:'undo'})), child);
});

test('a nested scrollable grid clips hidden targets and uses the visible row and column after scrolling', () => {
  const {Box, page, capture} = createLayoutHarness();
  const held = new Box('held', 'paragraph', page, [0, 0, 400, 50]);
  const group = new Box('grid', 'container', page, [0, 100, 400, 100],
    { display: 'grid', gridTemplateColumns: '200px 200px', overflow:'auto' });
  for (let index=0; index<4; index++) {
    new Box(String(index),'button',group,[(index%2)*200,100+Math.floor(index/2)*100,200,100]);
  }
  new Box('next', 'paragraph', page, [0, 200, 400, 100]);
  const geometry = capture(held, 50, 20);
  assert.equal(geometry.resolve('held', 350, 225).targetId, 'next');
  assert.equal(geometry.resolve('held', 350, 125).targetId, '1');
  group.scrollTop = 100;
  assert.deepEqual({...geometry.resolve('held', 350, 125)}, {targetId:'3',placement:'after'});
  assert.deepEqual({...geometry.resolve('held', 250, 125)}, {targetId:'3',placement:'before'});
});

test('full-size free ghosts are inert and removed on cancellation or leaving the parent', () => {
  const h = harness();
  const parent = h.source.parentElement;
  const preview = h.previewApi.createDragPreview(h.source, {x:250,y:180});
  const placement = {parent,left:100,top:65,width:700,height:240};
  preview.move(300, 230, placement);
  assert.equal(h.card.style.display, 'none');
  assert.equal(parent.children[1].hasAttribute('inert'), true);
  assert.equal(parent.children[1].hasAttribute('data-canvas-block-id'), false);
  preview.move(300, 260, {...placement,top:95});
  assert.equal(parent.children.length, 2);
  assert.equal(parent.children[1].style.top, '95px');
  preview.move(300, 390);
  assert.equal(parent.children.length, 1);
  preview.move(300, 230, placement);
  preview.remove();
  assert.equal(parent.children.length, 1);
  h.cleanup();
});

test('drag card scales content without reflow and keeps the preview bounded',()=>{
  const h=harness();h.send('pointermove');
  assert.equal(h.card.style.width,'360px');assert.equal(h.content.style.width,'700px');
  assert.equal(h.content.style.transform,'scale(0.48)');
  assert.equal(h.card.style.outline,'none');assert.equal(h.content.style.outline,'none');
  assert.equal(h.card.children[0].children[0].tagName,'SVG');
  assert.equal(h.card.children[0].children[1].textContent,'Text');
  h.send('pointermove',{clientX:4000,clientY:4000});h.tick();
  const parts=h.card.style.transform.match(/[\d.]+px/g).map(parseFloat);
  assert.ok(parts[0]+360<=1024);assert.ok(parts[1]+parseFloat(h.card.style.height)<=768);
  assert.equal(h.document.body.classList.contains('canvas-dragging'),true);h.cleanup();
  assert.equal(h.document.body.classList.contains('canvas-dragging'),false);
});
test('thin dividers get a compact labeled card instead of a full-width outlined bar',()=>{
 const h=harness({type:'divider',width:900,height:1});h.send('pointermove');
 assert.equal(h.card.style.width,'220px');assert.equal(h.card.style.height,'72px');
 assert.equal(h.card.children[0].children[1].textContent,'Divider');
 assert.equal(h.content.style.width,'900px');assert.equal(h.content.style.height,'1px');
 assert.equal(h.card.style.outline,'none');h.cleanup();
});
test('preview strips editor controls, labels, block identifiers and native drag attributes',()=>{
  const h=harness();h.send('pointermove');
  for(const node of [h.content,...h.content.querySelectorAll('*')]) for(const key of ['id','data-canvas-block-id','data-canvas-selected','draggable']) assert.equal(node.hasAttribute(key),false);
  assert.equal(h.content.querySelectorAll('[data-canvas-label]').length,0);
  assert.equal(h.card.hasAttribute('data-canvas-drag-preview'),true);
  assert.equal(h.card.hasAttribute('inert'),true);h.cleanup();
});
test('a second pointer cannot cancel or end the gesture',()=>{
  const h=harness();h.send('pointermove');h.send('pointercancel',{pointerId:9});h.send('pointerup',{pointerId:9});
  const card=h.card;assert.equal(card.removed,undefined);assert.deepEqual(h.calls,['start']);
  h.send('pointerup');assert.equal(h.calls.at(-1),'end');assert.equal(card.removed,1);assert.equal(h.events.size,0);
});
test('native browser dragging is prevented for pending and active pointer gestures',()=>{
  const h=harness();const pending=h.send('dragstart');assert.equal(pending.prevented,true);assert.equal(pending.stopped,true);
  h.send('pointermove');assert.equal(h.send('dragstart').prevented,true);
  h.send('pointercancel');assert.equal(h.calls.at(-1),'cancel');assert.equal(h.events.size,0);
});
test('lost mouse release and disconnected sources cancel once and remove every listener/frame',()=>{
  for(const reason of ['release','removed']) {
    const h=harness();h.send('pointermove');const card=h.card;
    if(reason==='release') h.send('pointermove',{pointerType:'mouse',buttons:0});
    else {h.source.isConnected=false;h.tick();}
    assert.equal(h.calls.at(-1),'cancel');assert.equal(card.removed,1);assert.equal(h.events.size,0);assert.equal(h.frames.size,0);
    h.cleanup();assert.equal(card.removed,1);
  }
});
test('horizontal edge scrolling keeps a wide canvas reachable',()=>{
  const h=harness();h.send('pointermove',{clientX:985,clientY:400});h.tick();
  assert.equal(h.scroll.scrollLeft,110);assert.equal(h.scroll.scrollTop,100);h.cleanup();
});
test('a tap below the movement threshold neither creates a card nor starts a drag',()=>{
 const h=harness();h.send('pointermove',{clientX:253,clientY:182});h.send('pointerup',{clientX:253,clientY:182});
 assert.equal(h.card,undefined);assert.deepEqual(h.calls,[]);assert.equal(h.events.size,0);
});
test('open-slot gestures track the pointer and clean up without creating a floating card', () => {
  for (const [event, expected] of [['pointerup', 'end'], ['pointercancel', 'cancel']]) {
    const h = harness({ previewType: 'slot' });
    h.send('pointermove');
    h.tick();
    assert.equal(h.card, undefined);
    assert.equal(h.document.body.classList.contains('canvas-dragging'), true);
    assert.deepEqual(h.calls[1], [270, 200]);
    h.send(event);
    assert.equal(h.calls.at(-1), expected);
    assert.equal(h.source.style['--canvas-held-y'], undefined);
    assert.equal(h.document.body.classList.contains('canvas-dragging'), false);
    assert.equal(h.events.size, 0);
    assert.equal(h.frames.size, 0);
  }
});
test('held Text keeps its grab offset when its layout slot shifts and only updates on movement', () => {
  const h = harness({ previewType: 'slot' });
  h.send('pointermove', { clientX: 295, clientY: 182 });
  assert.deepEqual(h.calls, []);
  h.send('pointermove');
  h.tick();
  assert.equal(h.source.getBoundingClientRect().top, 220);
  h.tick();
  assert.equal(h.calls.length, 2);
  h.source.layoutTop = 350;
  h.send('pointermove', { clientY: 240 });
  h.tick();
  assert.equal(h.source.getBoundingClientRect().top, 260);
  h.send('pointerup', { clientY: 250 });
  assert.deepEqual(h.calls.slice(-2), [[270, 250], 'end']);
});
test('a stationary open-slot drag stays under the pointer when content above it grows', () => {
  const h = harness({ previewType: 'slot' });
  h.send('pointermove');
  h.tick();
  const position = h.source.getBoundingClientRect().top;
  h.source.layoutTop += 120;
  h.resize();
  assert.equal(h.source.getBoundingClientRect().top, position);
  assert.deepEqual(h.calls.at(-1), [270, 200]);
  h.send('pointerup');
  const callCount = h.calls.length;
  h.resize();
  assert.equal(h.calls.length, callCount);
});
test('thumbnail metrics handle narrow screens, tall blocks and invalid geometry',()=>{
 const {getDragPreviewMetrics:metrics}=harness().previewApi;
 for(const [w,h,x,y,t,v] of [[900,1800,450,1500,'section',320],[100,10,-20,-20,'divider',160],[Infinity,NaN,NaN,NaN,'paragraph',NaN]]){
   const m=metrics(w,h,x,y,t,v);for(const key of ['width','height','scale','offsetX','offsetY']) assert.ok(Number.isFinite(m[key]));
   assert.ok(m.height<=232);assert.ok(m.width<=480);assert.ok(m.scale<=1);
 }
 const phone=metrics(900,1800,450,1500,'section',320);assert.ok(phone.width<=296);assert.equal(phone.mediaHeight,180);
});
