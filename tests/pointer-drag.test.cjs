const {test}=require('node:test');
const assert=require('node:assert/strict');
const {createDragHarness:harness}=require('./helpers/drag-dom.cjs');

test('drag card scales content without reflow and keeps the preview bounded',()=>{
  const h=harness();h.send('pointermove');
  assert.equal(h.card.style.width,'360px');assert.equal(h.content.style.width,'700px');
  assert.equal(h.content.style.transform,'scale(0.48)');
  assert.equal(h.card.style.outline,'none');assert.equal(h.content.style.outline,'none');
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
