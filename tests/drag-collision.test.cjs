const { test } = require('node:test');
const assert = require('node:assert/strict');
const load = require('./helpers/load-ts.cjs');
const {createVerticalSort, findDragSlot} = load('src/app/builder/_builder/canvas/drag-collision.ts');
const rect=(id,left,top,width=200,height=40)=>({id,left,top,width,height});
const vertical=[rect('a',0,0),rect('b',0,80),rect('c',0,160,100,120)];
test('vertical sorting uses the held center and keeps a stable slot through jitter and reversals', () => {
  const sort = createVerticalSort(vertical, 'b');
  assert.equal(sort(123), null);
  assert.deepEqual(sort(125), { targetId: 'c', placement: 'after' });
  assert.deepEqual(sort(117), { targetId: 'c', placement: 'after' });
  assert.equal(sort(115), null);
  assert.deepEqual(sort(-85), { targetId: 'a', placement: 'before' });
  assert.deepEqual(sort(-77), { targetId: 'a', placement: 'before' });
  assert.equal(sort(-75), null);
  assert.equal(createVerticalSort([vertical[0]], 'a')(200), null);
});
test('a tall image can move above Text while held near its top edge', () => {
  const blocks = [rect('text', 0, 24), rect('image', 0, 80, 200, 900)];
  const sort = createVerticalSort(blocks, 'image', 90);
  assert.equal(sort(-45), null);
  assert.deepEqual(sort(-55), { targetId: 'text', placement: 'before' });
});
test('gaps and blank aligned space resolve to stable insertion slots',()=>{
  assert.deepEqual(findDragSlot(vertical,'a',{x:100,y:65},'vertical'),{targetId:'b',placement:'before'});
  assert.deepEqual(findDragSlot(vertical,'a',{x:180,y:230},'vertical'),{targetId:'c',placement:'after'});
  assert.deepEqual(findDragSlot(vertical,'c',{x:100,y:-10},'vertical'),{targetId:'a',placement:'before'});
  assert.equal(findDragSlot(vertical,'a',{x:100,y:20},'vertical'),null);
});
test('wrapped grid slots resolve both rows and insertion sides',()=>{
  const grid=[rect('a',0,0,100,80),rect('b',140,0,100,80),rect('c',0,120,100,80),rect('d',140,120,100,80)];
  assert.deepEqual(findDragSlot(grid,'a',{x:150,y:130},'horizontal'),{targetId:'d',placement:'before'});
  assert.deepEqual(findDragSlot(grid,'a',{x:230,y:170},'horizontal'),{targetId:'d',placement:'after'});
  assert.deepEqual(findDragSlot(grid,'d',{x:110,y:20},'horizontal'),{targetId:'a',placement:'after'});
  assert.equal(findDragSlot(grid,'a',{x:NaN,y:20},'horizontal'),null);
  assert.equal(findDragSlot([],'a',{x:0,y:0},'vertical'),null);
});

test('captured geometry survives live layout movement and tracks scroll without stale DOM hits',()=>{
  const fs=require('node:fs'),ts=require('typescript'),vm=require('node:vm');
  class Node {
    constructor(id,top){this.dataset={canvasBlockId:id};this.top=top;this.height=40;this.isConnected=true;}
    getBoundingClientRect(){return{left:0,top:this.top,width:200,height:this.height,right:200,bottom:this.top+this.height};}
  }
  const a=new Node('a',0),b=new Node('b',80);
  const viewport={scrollLeft:0,scrollTop:0,getBoundingClientRect:()=>({left:0,top:0,right:300,bottom:300})};
  const parent={children:[a,b],getBoundingClientRect:()=>({left:0,top:0,right:200,bottom:120})};
  a.parentElement=parent;a.closest=()=>viewport;
  b.parentElement=parent;b.closest=()=>viewport;
  const exports={};
  const code=ts.transpileModule(fs.readFileSync('src/app/builder/_builder/canvas/drag-geometry.ts','utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}}).outputText;
  vm.runInNewContext(code,{exports,require:()=>({createVerticalSort,findDragSlot}),HTMLElement:Node,getComputedStyle:n=>n===parent?{display:'flex',flexDirection:'column'}:{translate:n.translate??'none'}});
  const held = exports.captureDragGeometry(b, undefined, 100);
  assert.equal(held.resolve('b', 100, 30), null);
  a.height = 100;
  a.top = 500; // Projected positions must not replace the starting slots.
  assert.equal(held.resolve('b', 400, 30, true), null);
  assert.deepEqual({...held.resolve('b', 100, 30)}, {targetId:'a',placement:'before'});
  a.height = 40;
  a.top = 0;
  b.top = 20;
  b.translate = '0px -60px';
  const interrupted = exports.captureDragGeometry(b, undefined, 40);
  assert.deepEqual({...interrupted.resolve('b', 100, 10)}, {targetId:'a',placement:'before'});
  b.top = 80;
  b.translate = 'none';
  const geometry=exports.captureDragGeometry(a);
  assert.equal(geometry.axis,'vertical');
  assert.deepEqual({...geometry.resolve('a',100,110)},{targetId:'b',placement:'after'});
  b.top=0; // The hovered sibling slides away during live preview.
  assert.deepEqual({...geometry.resolve('a',100,110)},{targetId:'b',placement:'after'});
  viewport.scrollTop=60;
  assert.deepEqual({...geometry.resolve('a',100,50)},{targetId:'b',placement:'after'});
  assert.equal(geometry.resolve('a',400,50),null);
  assert.equal(geometry.resolve('a',100,301),null);
  a.isConnected=false;assert.equal(geometry.resolve('a',100,50),null);
});

test('a drag finds the exact column, the edge of an occupied slot, or a page insertion', () => {
  const { findCanvasDrop } = load('src/app/builder/_builder/canvas/drag-collision.ts');
  const { getCanvasMoveRules } = load('src/app/builder/_builder/state/drag-utils.ts');
  const shapes = [
    { ...rect('content', 155, 210, 100, 30), parentId: 'right', type: 'paragraph', depth: 3, axis: 'vertical' },
    { ...rect('left', 0, 180, 120, 100), parentId: 'grid', type: 'container', depth: 2, axis: 'horizontal' },
    { ...rect('right', 140, 180, 120, 100), parentId: 'grid', type: 'container', depth: 2, axis: 'horizontal' },
    { ...rect('grid', 0, 180, 260, 100), type: 'grid-2', depth: 1, axis: 'vertical' },
    { ...rect('source', 0, 0, 260, 40), type: 'paragraph', depth: 1, axis: 'vertical' },
  ];
  const elements = shapes.map(({ id, parentId, type }) => ({ id, parentId, type, styles: {} }));
  const folders = new Map([
    [undefined, [shapes[3], shapes[4]]], ['grid', [shapes[1], shapes[2]]], ['right', [shapes[0]]],
  ]);
  const at = (id, x, y) => {
    const rules = getCanvasMoveRules(elements, id);
    return findCanvasDrop(shapes, folders, id, rules.sourceParentId, { x, y }, null, drop => !!rules.resolve(drop), true);
  };
  assert.deepEqual(at('source', 45, 230), { targetId: 'left', placement: 'inside' });
  assert.deepEqual(at('source', 190, 220), { targetId: 'content', placement: 'before' });
  assert.deepEqual(at('source', 190, 248), { targetId: 'content', placement: 'after' });
  assert.equal(at('source', 129, 225), null, 'grid gutter is not a column');
  assert.deepEqual(at('source', 129, 271), { targetId: 'grid', placement: 'after' });
  assert.deepEqual(at('content', 180, 310), { targetId: 'grid', placement: 'after' });
  assert.equal(at('grid', 45, 230), null, 'cannot drop into your own column');
});
