const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),ts=require('typescript'),vm=require('node:vm');
test('pre-mutation positions preserve both directions and in-flight visual positions',()=>{
 const exports={};class Element{constructor(top){this.top=top;this.dataset={canvasBlockId:'block'};}getBoundingClientRect(){return{left:0,top:this.top}}}
 vm.runInNewContext(ts.transpileModule(fs.readFileSync('src/app/builder/_builder/canvas/layout-motion-snapshot.ts','utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}}).outputText,{exports,HTMLElement:Element});
 const child=new Element(150),parent={children:[child],scrollTop:20,scrollLeft:0,getBoundingClientRect:()=>({left:0,top:100})};
 exports.captureLayoutMotion(parent,'up');child.top=100;assert.equal(exports.consumeLayoutMotion(child,'up').y,70);
 child.top=125;exports.captureLayoutMotion(parent,'reverse');child.top=200;assert.equal(exports.consumeLayoutMotion(child,'reverse').y,45);
 assert.equal(exports.consumeLayoutMotion(child,'reverse'),undefined);
 exports.captureLayoutMotion(parent,'future');assert.equal(exports.consumeLayoutMotion(child,'unrelated'),undefined);
});
