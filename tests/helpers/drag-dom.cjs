/* eslint-disable @typescript-eslint/no-require-imports -- CommonJS test harness for the Node test runner. */
const fs=require('node:fs'),ts=require('typescript'),vm=require('node:vm');
const load=require('./load-ts.cjs');
function createDragHarness({width=700,height=240,type='paragraph',previewType='card'}={}) {
 const events=new Map(),frames=new Map();let serial=0;
 class Node {
  constructor(tag='div'){this.tagName=tag.toUpperCase();this.attrs=new Map();this.children=[];this.style={setProperty(k,v){this[k]=v;},removeProperty(k){delete this[k];}};this.isConnected=true;}
  get attributes(){return [...this.attrs].map(([name,value])=>({name,value}));}
  get dataset(){return Object.fromEntries([...this.attrs].filter(([k])=>k.startsWith('data-')).map(([k,v])=>[k.slice(5).replace(/-([a-z])/g,(_,c)=>c.toUpperCase()),v]));}
  setAttribute(k,v){this.attrs.set(k,String(v));}removeAttribute(k){this.attrs.delete(k);}hasAttribute(k){return this.attrs.has(k);}
  append(...nodes){for(const n of nodes){n.parentElement=this;this.children.push(n);}}
  querySelector(selector){
    if(selector===':scope > [data-canvas-label] svg')return this.children.find(n=>n.hasAttribute('data-canvas-label'))?.children.find(n=>n.tagName==='SVG') ?? null;
    return null;
  }
  querySelectorAll(selector){const all=this.children.flatMap(n=>[n,...n.querySelectorAll('*')]);if(selector==='*')return all;const keys=[...selector.matchAll(/\[([\w-]+)/g)].map(m=>m[1]);return all.filter(n=>keys.some(k=>n.hasAttribute(k)));}
  cloneNode(deep){const n=new Node(this.tagName);n.attrs=new Map(this.attrs);Object.assign(n.style,this.style);if(deep)n.append(...this.children.map(c=>c.cloneNode(true)));return n;}
  remove(){this.removed=(this.removed||0)+1;if(this.parentElement)this.parentElement.children=this.parentElement.children.filter(n=>n!==this);}
 }
 const body=new Node('body');const classes=new Set();body.classList={add:c=>classes.add(c),remove:c=>classes.delete(c),contains:c=>classes.has(c)};
 const document={body,createElement:tag=>new Node(tag)};
 const scroll={scrollTop:100,scrollLeft:100,scrollHeight:1200,clientHeight:1000,getBoundingClientRect:()=>({left:0,right:1000,top:0,bottom:1000})};
 const source=new Node();source.setAttribute('id','a');source.setAttribute('data-canvas-block-id','a');source.setAttribute('data-canvas-block-type',type);source.setAttribute('data-canvas-selected','true');source.setAttribute('draggable','true');
 const child=new Node(type==='divider'?'hr':'p');child.setAttribute('id','nested');child.setAttribute('data-canvas-block-id','child');child.setAttribute('draggable','true');source.append(child);
 const label=new Node();label.setAttribute('data-canvas-label','');label.append(new Node('svg'));source.append(label);
 source.closest=selector=>selector==='[data-canvas-scroll]'?scroll:null;
 source.layoutTop=200;
 source.getBoundingClientRect=()=>({left:100,top:source.layoutTop+(parseFloat(source.style['--canvas-held-y'])||0),width,height});
 const window={innerWidth:1024,innerHeight:768,addEventListener:(k,f)=>events.set(k,f),removeEventListener:k=>events.delete(k)};
 const stack=new Node();stack.append(source);stack.getBoundingClientRect=()=>({height:source.layoutTop+height});
 let observeResize;
 const env={document,window,getComputedStyle:()=>({fontFamily:'Inter',fontSize:'16px',lineHeight:'24px',color:'#01303f',backgroundColor:'transparent',getPropertyValue:()=> '#02a9f7'}),requestAnimationFrame:f=>{frames.set(++serial,f);return serial;},cancelAnimationFrame:id=>frames.delete(id),ResizeObserver:class{constructor(callback){observeResize=callback;}observe(){}disconnect(){observeResize=undefined;}}};
 function module(file,deps){const exports={};vm.runInNewContext(ts.transpileModule(fs.readFileSync(file,'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}}).outputText,{...env,exports,require:n=>deps[n]});return exports;}
 const previewApi=module('src/app/builder/_builder/canvas/drag-preview.ts',{'../state/builder-labels':load('src/app/builder/_builder/state/builder-labels.ts')});
 const pointerApi=module('src/app/builder/_builder/canvas/pointer-drag.ts',{'./drag-preview':previewApi});
 const calls=[];
 const cleanup=pointerApi.startPointerDrag({pointerId:4,clientX:250,clientY:180},source,{onStart:()=>calls.push('start'),onMove:(x,y)=>calls.push([x,y]),onEnd:()=>calls.push('end'),onCancel:()=>calls.push('cancel')},previewType);
 const send=(type,extras={})=>{const e={pointerId:4,clientX:270,clientY:200,preventDefault(){this.prevented=true;},stopPropagation(){this.stopped=true;},...extras};events.get(type)?.(e);return e;};
 const tick=()=>{const work=[...frames.values()];frames.clear();work.forEach(f=>f());};
 return {source,child,scroll,events,frames,calls,send,tick,cleanup,document,previewApi,resize:()=>observeResize?.(),get card(){return body.children[0]},get content(){return body.children[0]?.children[1]?.children[0]}};
}

function createLayoutHarness() {
  const root = 'src/app/builder/_builder/';
  const nodes = [];
  class Box {
    constructor(id, type, parent, [left, top, width, height], css) {
      this.dataset = { canvasBlockId: id, canvasBlockType: type };
      this.parentElement = parent;
      this.children = [];
      this.isConnected = true;
      this.scrollTop = this.scrollLeft = 0;
      this.css = { display: 'flex', flexDirection: 'column', ...css };
      this.rect = { left, top, width, height, right: left + width, bottom: top + height };
      parent?.children.push(this);
      if (id) nodes.push(this);
    }
    closest() { return page; }
    querySelector() { return page; }
    querySelectorAll() { return nodes; }
    getBoundingClientRect() { return this.rect; }
  }
  const page = new Box(undefined, undefined, null, [0, 0, 800, 800]);
  const exports = {};
  const file = root + 'canvas/drag-geometry.ts';
  const code = ts.transpileModule(fs.readFileSync(file, 'utf8'), {
    compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022},
  }).outputText;
  vm.runInNewContext(code, {
    exports, HTMLElement: Box, getComputedStyle: node => node.css,
    require: () => load(root + 'canvas/drag-collision'),
  });
  const {getCanvasMoveRules} = load(root + 'state/drag-utils');
  function capture(source, x, y) {
    const elements = nodes.map(node => ({
      id: node.dataset.canvasBlockId, parentId: node.parentElement.dataset.canvasBlockId,
      type: node.dataset.canvasBlockType, styles: node.styles ?? {},
    }));
    const rules = getCanvasMoveRules(elements, source.dataset.canvasBlockId);
    return exports.captureDragGeometry(source, rules, undefined, {x, y});
  }
  return { Box, page, capture };
}
module.exports={createDragHarness,createLayoutHarness};
