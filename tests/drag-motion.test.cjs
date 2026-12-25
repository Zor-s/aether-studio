/* eslint-disable @typescript-eslint/no-require-imports -- CommonJS test harness for the Node test runner. */
const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const ts = require('typescript');
const load = require('./helpers/load-ts.cjs');
const { canReorderSiblings, dropCanvasBlock, getCanvasMoveRules, getDropPlacement, reorderSiblingElements } = load('src/app/builder/_builder/state/drag-utils.ts');
const factory = load('src/app/builder/_builder/state/element-factory.ts');
const block = (id, parentId) => ({ id, parentId, type:'paragraph',category:'basic',content:id,styles:{} });
const ids = elements => elements.map(element => element.id);

test('drop placement follows the midpoint on the actual layout axis', () => {
  const rect={left:100,top:100,width:200,height:80};
  assert.equal(getDropPlacement(rect,{x:120,y:120}),'before');
  assert.equal(getDropPlacement(rect,{x:120,y:160}),'after');
  assert.equal(getDropPlacement(rect,{x:120,y:160},'horizontal'),'before');
  assert.equal(getDropPlacement(rect,{x:250,y:120},'horizontal'),'after');
});
test('before/after insertion works independently of movement direction', () => {
  const a=['a','b','c','d'].map(id=>block(id));
  assert.deepEqual(ids(reorderSiblingElements(a,'a','c','before')),['b','a','c','d']);
  assert.deepEqual(ids(reorderSiblingElements(a,'a','c','after')),['b','c','a','d']);
  assert.deepEqual(ids(reorderSiblingElements(a,'d','b','before')),['a','d','b','c']);
  assert.deepEqual(ids(reorderSiblingElements(a,'d','b','after')),['a','b','d','c']);
  assert.equal(reorderSiblingElements(a,'a','b','before'),a);
  assert.equal(reorderSiblingElements(a,'b','a','after'),a);
  assert.deepEqual(ids(a),['a','b','c','d']);
});
test('self, missing, cross-parent, cyclic, and malformed drops are safe no-ops', () => {
  const a=[block('parent'),block('child','parent'),block('other')];
  for(const [source,target] of [['parent','parent'],['missing','other'],['parent','child'],['child','other']]) {
    assert.equal(canReorderSiblings(a,source,target),false);
    assert.equal(reorderSiblingElements(a,source,target,'after'),a);
  }
  const cyclic=[block('a','cycle'),block('b','cycle'),block('cycle','cycle')];
  assert.equal(canReorderSiblings(cyclic,'a','b'),false);
  assert.equal(canReorderSiblings([block('a'),block('a'),block('b')],'a','b'),false);
  assert.equal(reorderSiblingElements(a,'parent','other','sideways'),a);
});
test('reordering parent records keeps child relationships and object identities intact', () => {
  const a=[block('a'),block('child','a'),block('b'),block('other-child','b')];
  const next=reorderSiblingElements(a,'a','b','after');
  assert.deepEqual(ids(next),['child','b','a','other-child']);
  assert.equal(next.find(x=>x.id==='child').parentId,'a');
  for(const item of next) assert.equal(item,a.find(x=>x.id===item.id));
});

function sourceModule(file, dependencies, environment) {
  const exports={};
  const code=ts.transpileModule(fs.readFileSync(file,'utf8'),{fileName:file,compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022,jsx:ts.JsxEmit.ReactJSX}}).outputText;
  vm.runInNewContext(code,{exports,require:name=>dependencies[name],...environment},{filename:file});
  return exports;
}
function motionHarness() {
  let captured;
  const slots=[];let cursor=0,pending=[];const animations=[],microtasks=[];
  const parent={scrollLeft:0,scrollTop:0,getBoundingClientRect:()=>({left:0,top:0})};
  const element={parentElement:parent,point:{left:0,top:100},getBoundingClientRect(){return this.point;},closest:()=>null,animate(frames,options){const animation={frames,options,canceled:false,cancel(){this.canceled=true;},finished:Promise.resolve()};animations.push(animation);return animation;}};
  const media={matches:false,addEventListener(){},removeEventListener(){}};
  const react={useRef:value=>{const i=cursor++;return slots[i]??(slots[i]={current:value});},useLayoutEffect:(fn,deps)=>{const i=cursor++;const old=slots[i];if(!old||deps.some((dep,n)=>dep!==old.deps[n]))pending.push(()=>{old?.cleanup?.();slots[i]={deps,cleanup:fn()};});}};
  const {useLayoutMotion}=sourceModule('src/app/builder/_builder/canvas/use-layout-motion.ts',{react,'./layout-motion-snapshot':{consumeLayoutMotion:()=>{const point=captured;captured=undefined;return point;}}},{window:{matchMedia:()=>media},getComputedStyle:()=>({translate:'none'}),ResizeObserver:class{observe(){}unobserve(){}disconnect(){}},requestAnimationFrame:()=>1,cancelAnimationFrame(){},queueMicrotask:fn=>microtasks.push(fn)});
  const ref={current:element};
  const render=(key,options={})=>{cursor=0;pending=[];useLayoutMotion({ref,id:'a',layoutKey:key,...options});pending.forEach(fn=>fn());};
  const cleanEffects = () => slots.forEach((slot, index) => {
    if (slot.deps) { slot.cleanup?.(); delete slots[index]; }
  });
  const flushMicrotasks = () => microtasks.splice(0).forEach(fn => fn());
  return {
    element, parent, media, animations, render, capture:point=>{captured=point;},
    replay(key, options) { cleanEffects(); render(key, options); flushMicrotasks(); },
    unmount() { cleanEffects(); flushMicrotasks(); },
  };
}
test('FLIP uses parent-relative movement and preserves authored transforms', () => {
  const h=motionHarness();h.render('a,b');assert.equal(h.animations.length,0);
  h.element.point={left:0,top:200};h.render('b,a');assert.equal(h.animations.length,1);
  assert.equal(h.animations[0].frames[0].translate,'0px -100px');assert.equal(h.animations[0].options.composite,'add');
  assert.ok(!('transform' in h.animations[0].frames[0]));
  h.parent.getBoundingClientRect=()=>({left:0,top:100});h.element.point={left:0,top:300};h.render('parent-moved');
  assert.equal(h.animations.length,1,'moving an ancestor should not animate its child twice');h.unmount();assert.equal(h.animations[0].canceled,true);
});
test('new blocks enter gently; drag and reduced-motion conditions skip animation', () => {
  const h=motionHarness();h.render('start',{enter:true});assert.equal(h.animations.length,1);
  h.element.point={left:0,top:200};h.render('drag',{suspend:true});assert.equal(h.animations.length,1);
  h.media.matches=true;h.element.point={left:0,top:300};h.render('reduced');assert.equal(h.animations.length,1);
  h.unmount();
});

function providerHarness(initialElements) {
  const slots=[],effects=[],timers=new Map(),microtasks=[];let cursor=0,currentValue,version=0,gesture;
  const calls=[];
  const react={
    createContext:()=>({Provider:{}}), useContext:()=>currentValue,
    useState(initial){const i=cursor++;if(!slots[i])slots[i]={value:typeof initial==='function'?initial():initial};return[slots[i].value,next=>slots[i].value=typeof next==='function'?next(slots[i].value):next];},
    useRef(initial){const i=cursor++;return slots[i]??(slots[i]={current:initial});},
    useMemo(fn,deps){const i=cursor++;const old=slots[i];if(!old||deps.some((d,n)=>d!==old.deps[n]))slots[i]={deps,value:fn()};return slots[i].value;},
    useEffect(fn,deps){const i=cursor++;const old=slots[i];if(!old||deps.some((d,n)=>d!==old.deps[n]))effects.push(()=>{old?.cleanup?.();slots[i]={deps,cleanup:fn()};});},
  };
  react.useCallback=(fn,deps)=>react.useMemo(()=>fn,deps);
  let hit=null;
  const node={};
  const env={window:{addEventListener(){},removeEventListener(){}},Date,queueMicrotask:fn=>microtasks.push(fn),setTimeout:fn=>{timers.set(++version,fn);return version;},clearTimeout:id=>timers.delete(id)};
  const api=sourceModule('src/app/builder/_builder/canvas/use-canvas-drag.tsx',{react,'react-dom':{flushSync:fn=>fn()},'react/jsx-runtime':{jsx:(type,props)=>({type,props})},'../state/element-factory':factory,'../state/drag-utils':{dropCanvasBlock,getCanvasMoveRules,reorderSiblingElements},'./layout-motion-snapshot':{captureLayoutMotion:()=>{}},'./drag-geometry':{captureDragGeometry:()=>({axis:'vertical',resolve:()=>hit})},'./pointer-drag':{startPointerDrag:(event,source,callbacks)=>{gesture=callbacks;return()=>{}}}},env);
  let props={elements:initialElements,onReorder:(...args)=>calls.push(args),children:null};
  const render=patch=>{props={...props,...patch};cursor=0;effects.length=0;const rendered=api.CanvasDragProvider(props);currentValue=rendered.props.value;effects.splice(0).forEach(fn=>fn());};
  const hook=id=>api.useCanvasDrag({element:props.elements.find(el=>el.id===id)||block(id),anchorRef:{current:node}});
  const pointerEvent=(overrides={})=>({button:0,pointerType:'mouse',isPrimary:true,nativeEvent:{},currentTarget:node,target:{closest:selector=>selector==='[data-canvas-block-id]'?node:null},preventDefault(){this.prevented=true;},stopPropagation(){},...overrides});
  const flush=()=>{microtasks.splice(0).forEach(fn=>fn());render();};
  render();flush();
  return{render,hook,calls,pointerEvent,flushMicrotasks:flush,
    start(id,handle=false){(handle?hook(id).dragHandleProps:hook(id).nativeHandlers)[handle?'onPointerDown':'onPointerDown'](pointerEvent());gesture.onStart();render();},
    over(targetId,placement='after',position){hit=targetId?{targetId,placement,position}:null;gesture.onMove(0,0);render();},
    end(){gesture.onEnd();render();},cancel(){gesture.onCancel();render();},
    unmount(){slots.forEach(slot=>slot.cleanup?.());},get value(){return currentValue;}, get gesture(){return gesture;}};
}
test('body and handle use the same pointer preview; history commits once on release', () => {
  for(const handle of [false,true]) {
    const h=providerHarness([block('a'),block('b'),block('c')]);
    h.start('a',handle);assert.equal(h.hook('a').isDragging,true);
    assert.equal(h.hook('a').showOpenSlot,true);assert.equal(h.hook('b').showOpenSlot,false);
    h.over('c');assert.equal(ids(h.value.previewElements).join(','),'b,c,a');assert.equal(h.calls.length,0);
    h.over('b','before');assert.equal(ids(h.value.previewElements).join(','),'a,b,c');
    h.over('c');h.end();assert.deepEqual(h.calls,[['a','c','after']]);assert.equal(h.value.session,null);assert.equal(h.hook('a').isSettling,false);
    const click=h.pointerEvent();h.hook('a').nativeHandlers.onClickCapture(click);assert.equal(click.prevented,true);
    h.end();assert.equal(h.calls.length,1);h.unmount();
  }
});
test('returning to the original slot and cancelled/outside drags preserve the tree and history', () => {
  const h=providerHarness([block('a'),block('b')]);h.start('a');h.over('b');h.over(null);
  assert.equal(ids(h.value.previewElements).join(','),'a,b');h.end();assert.equal(h.calls.length,0);
  h.start('a');h.over('b');h.cancel();assert.equal(h.value.session,null);assert.equal(h.calls.length,0);h.unmount();
});
test('free positioning commits the latest coordinates once without reordering overlapping children', () => {
  const group = {...block('group'), type:'container', styles:{direction:'free'}};
  const elements = [group, block('held', group.id), block('peer', group.id)];
  const h = providerHarness(elements);
  h.start('held');
  h.over('group', 'inside', {x:20,y:30});
  h.cancel();
  assert.equal(h.calls.length, 0);
  h.start('held', true);
  h.over('group', 'inside', {x:50,y:25});
  h.over('group', 'inside', {x:90,y:0});
  assert.equal(h.value.previewElements, elements);
  assert.equal(h.calls.length, 0);
  h.end();
  assert.deepEqual(h.calls, [['held', 'group', 'inside', {x:90,y:0}]]);
  h.unmount();
});
test('mouse body drag ignores nested blocks and editor controls; touch body allows scrolling', () => {
  const h=providerHarness([block('a'),block('b')]);
  const interactive=h.pointerEvent({target:{closest:()=>({})}});h.hook('a').nativeHandlers.onPointerDown(interactive);assert.equal(h.gesture,undefined);
  const touch=h.pointerEvent({pointerType:'touch'});h.hook('a').nativeHandlers.onPointerDown(touch);assert.equal(h.gesture,undefined);assert.ok(!touch.prevented);
  const native=h.pointerEvent();h.hook('a').nativeHandlers.onDragStart(native);assert.equal(native.prevented,true);assert.equal(h.hook('a').nativeHandlers.draggable,false);h.unmount();
});
test('document changes and source removal cancel drag sessions', () => {
  for(const patch of [{elements:[block('b')]},{elements:[block('a'),block('b')]}]) {
    const h=providerHarness([block('a'),block('b')]);h.start('a');h.over('b');h.render(patch);h.flushMicrotasks();assert.equal(h.value.session,null);assert.equal(h.calls.length,0);h.unmount();
  }
});
test('shared layout key ignores typing but follows the temporary order while held', () => {
  const h=providerHarness([block('a'),block('b')]);const key=h.value.layoutKey;
  h.render({elements:[{...block('a'),content:'new text'},block('b')]});h.flushMicrotasks();assert.equal(h.value.layoutKey,key);
  h.start('a');h.over('b');assert.notEqual(h.value.layoutKey,key);h.cancel();assert.equal(h.value.layoutKey,key);h.unmount();
});

test('FLIP animates upward, downward, and a reversal with equal duration',()=>{
 const h=motionHarness();h.render('start');
 h.element.point={left:0,top:0};h.render('up');
 assert.equal(h.animations.at(-1).frames[0].translate,'0px 100px');
 h.element.point={left:0,top:200};h.render('down');
 assert.equal(h.animations.at(-1).frames[0].translate,'0px -200px');
 h.element.point={left:0,top:50};h.render('reverse');
 assert.equal(h.animations.at(-1).frames[0].translate,'0px 150px');
 assert.equal(h.animations.length,3);assert.ok(h.animations.every(a=>a.options.duration===240));h.unmount();
});

test('rapid reversal starts from the captured visual position rather than a stale baseline',()=>{
 const h=motionHarness();h.render('start');
 h.element.point={left:0,top:0};h.capture({x:0,y:100});h.render('up');
 assert.equal(h.animations.at(-1).frames[0].translate,'0px 100px');
 h.element.point={left:0,top:200};h.capture({x:0,y:40});h.render('reverse');
 assert.equal(h.animations.at(-1).frames[0].translate,'0px -160px');h.unmount();
});

test('the held block lands from its captured position when the projected order is already correct', () => {
  const h = motionHarness();
  h.render('projected', { suspend: true });
  h.capture({ x: 0, y: 135 });
  h.render('projected');
  assert.equal(h.animations.at(-1).frames[0].translate, '0px 35px');
  h.unmount();
});

test('replaying layout effects on either node in a swap preserves its in-flight movement', () => {
  for (const [start, end] of [[100, 160], [160, 100]]) {
    const h = motionHarness();
    h.element.point = { left: 0, top: start };
    h.render('original', { enter: true });
    h.render('projected', { enter: true, suspend: true });
    h.capture({ x: 0, y: start });
    h.element.point = { left: 0, top: end };
    h.render('projected', { enter: true });
    const settle = h.animations.at(-1);
    assert.equal(settle.frames[0].translate, `0px ${start - end}px`);
    h.replay('projected', { enter: true });
    assert.equal(h.animations.length, 2);
    assert.equal(settle.canceled, false);
    h.unmount();
    assert.equal(settle.canceled, true);
  }
});

test('held sorting changes sibling visual order while keeping committed DOM input stable',()=>{
 const a=block('a'),b=block('b'),c=block('c');const h=providerHarness([a,b,c]);
 h.start('c');h.over('a','before');
 assert.equal(h.hook('c').order,0);assert.equal(h.hook('a').order,1);assert.equal(h.hook('b').order,2);
 assert.deepEqual(h.value.previewElements.map(x=>x.id),['c','a','b']);assert.equal(h.calls.length,0);
 h.over('b','after');assert.equal(h.hook('a').order,0);assert.equal(h.hook('b').order,1);assert.equal(h.hook('c').order,2);
 h.cancel();assert.equal(h.hook('a').order,undefined);h.unmount();
});

test('a cross-layout drag previews a destination without reparenting until release', () => {
  const grid = { ...block('grid'), type: 'grid-2' };
  const col = { ...block('col-2', grid.id), type: 'container' };
  const elements = [block('quote'), grid, col];
  const h = providerHarness(elements);
  h.start('quote');
  h.over(col.id, 'inside');
  assert.equal(h.hook(col.id).dropPlacement, 'inside');
  assert.equal(h.hook('quote').showSourceSlot, false);
  assert.equal(h.hook('quote').showOpenSlot, false);
  assert.equal(h.value.previewElements, elements);
  assert.equal(h.calls.length, 0);
  h.cancel();
  assert.equal(h.hook(col.id).dropPlacement, null);
  assert.equal(h.calls.length, 0);
  h.start('quote');
  h.over(col.id, 'inside');
  h.end();
  assert.deepEqual(h.calls, [['quote', 'col-2', 'inside']]);
  h.unmount();
});
