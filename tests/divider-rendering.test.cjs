const {test}=require('node:test');
const assert=require('node:assert/strict');
const load=require('./helpers/load-ts.cjs');
const {compileLayout}=load('src/lib/compiler/compiler.ts');
const {generateResponsiveCSS}=load('src/lib/compiler/css-generator.ts');
const settings={seoTitle:'Page',seoDescription:'',customJs:'',faviconUrl:'',themePalette:{iceBlue:'#fff',skyBlue:'#ccc',cyanActive:'#00f',deepTeal:'#444',darkSlate:'#000'},backgroundColor:'#fff',textColor:'#111',fontFamily:'Inter',widthMode:'boxed-md',padding:'space-lg',gap:'space-lg'};
const divider={id:'line',type:'divider',category:'basic',content:'',styles:{borderStyle:'solid',borderWidth:'4',borderColor:'#123456',padding:'space-sm',mobile:{borderWidth:'2'}}};
test('export and responsive divider widths keep side/bottom strokes at zero',()=>{
 const html=compileLayout([divider],settings);assert.match(html,/<hr[^>]*border-right-width: 0; border-bottom-width: 0; border-left-width: 0/);
 const css=generateResponsiveCSS([divider],settings.themePalette);assert.match(css,/border-width: 0 !important; border-top-width: 2px !important/);
});
