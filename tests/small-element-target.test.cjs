const {test}=require('node:test');
const assert=require('node:assert/strict');
const load=require('./helpers/load-ts.cjs');
const {findSmallTarget,isSmallTarget,getSmallTargetRect}=load('src/app/builder/_builder/canvas/small-element-target.ts');
const target=(value,left,top,width,height,depth=1)=>({value,rect:{left,top,width,height},depth});
test('a horizontal divider gains vertical tolerance without expanding its width',()=>{
 const line=target('line',100,100,400,1);
 assert.equal(findSmallTarget([line],250,88),'line');
 assert.equal(findSmallTarget([line],250,113),'line');
 assert.equal(findSmallTarget([line],250,126),null);
 assert.equal(findSmallTarget([line],99,100),null);
 assert.equal(line.rect.height,1);
});
test('narrow vertical blocks and tiny points expand only the undersized axes',()=>{
 assert.equal(findSmallTarget([target('vertical',100,100,1,300)],88,200),'vertical');
 assert.equal(findSmallTarget([target('vertical',100,100,1,300)],100,99),null);
 assert.equal(findSmallTarget([target('dot',100,100,0,0)],112,112),'dot');
 assert.equal(findSmallTarget([target('dot',100,100,0,0)],125,100),null);
});
test('overlapping halos choose the nearest block and deepest child on equal distance',()=>{
 const a=target('a',0,100,300,1),b=target('b',0,120,300,1);
 assert.equal(findSmallTarget([a,b],150,109),'a');
 assert.equal(findSmallTarget([a,b],150,113),'b');
 assert.equal(findSmallTarget([a,{...a,value:'child',depth:3}],150,100),'child');
});
test('large targets and invalid geometry are excluded',()=>{
 assert.equal(isSmallTarget({width:100,height:100}),false);
 assert.equal(findSmallTarget([target('large',0,0,100,100)],50,50),null);
 assert.equal(findSmallTarget([target('invalid',0,0,-1,1)],0,0),null);
 assert.equal(findSmallTarget([target('nan',0,NaN,10,10)],0,0),null);
});

test('nearby selection now reaches a generous 48px band around tiny axes',()=>{
 assert.equal(findSmallTarget([target('line',100,100,400,1)],250,78),'line');
 assert.equal(findSmallTarget([target('line',100,100,400,1)],250,122),'line');
 assert.equal(findSmallTarget([target('vertical',100,100,1,300)],78,200),'vertical');
 assert.equal(isSmallTarget({width:400,height:32}),false);
});

test('the outlined area and hit testing share every edge on both axes',()=>{
 for(const rect of [{left:100,top:100,width:400,height:1},{left:100,top:100,width:1,height:300},{left:100,top:100,width:0,height:0},{left:100,top:100,width:10,height:12}]){
  const area=getSmallTargetRect(rect), candidate={value:'block',rect,depth:1};
  for(const [x,y] of [[area.left,area.top],[area.left+area.width,area.top+area.height],[area.left+area.width/2,area.top+area.height/2]]) assert.equal(findSmallTarget([candidate],x,y),'block');
  assert.equal(findSmallTarget([candidate],area.left-0.1,area.top),null);
  assert.equal(findSmallTarget([candidate],area.left,area.top-0.1),null);
  assert.equal(findSmallTarget([candidate],area.left+area.width+0.1,area.top),null);
  assert.equal(findSmallTarget([candidate],area.left,area.top+area.height+0.1),null);
 }
 assert.deepEqual(getSmallTargetRect({left:10,top:20,width:100,height:32}),{left:10,top:20,width:100,height:32});
});
