const {test}=require('node:test');
const assert=require('node:assert/strict');
const load=require('./helpers/load-ts.cjs');
const {makeHistoryRecord,parseHistoryRecord}=load('src/app/builder/_builder/persistence/history-persistence.ts');
const {createEditorHistory,editorHistoryReducer:reduce}=load('src/app/builder/_builder/state/editor-history.ts');
const settings={seoTitle:'Page',themePalette:{iceBlue:'#fff',skyBlue:'#ccc',cyanActive:'#00f',deepTeal:'#444',darkSlate:'#000'}};
const element=i=>({id:'text',type:'paragraph',content:String(i),category:'basic',styles:{}});
const build=()=>{let h=createEditorHistory({elements:[element(0)],settings});for(let i=1;i<=20;i++)h=reduce(h,{type:'update',id:'text',updates:{content:String(i)},time:i*1000});return h;};
test('persisted window contains current plus nine undo states without mutating live history',()=>{
 const live=build();const record=makeHistoryRecord(live,42,'tab');
 assert.equal(live.entries.length,21);assert.equal(record.history.entries.length,10);assert.equal(record.history.index,9);
 assert.equal(record.history.entries[0].elements[0].content,'11');
 const recovered=parseHistoryRecord(JSON.stringify(record),settings);assert.equal(recovered.history.entries[9].elements[0].content,'20');
 assert.equal(recovered.history.group,null);assert.equal(recovered.history.selectedId,null);
});
test('persisting after undo always retains the exact current page and uses spare slots for redo',()=>{
 const live={...build(),index:3};const record=makeHistoryRecord(live,42,'tab');
 assert.equal(record.history.index,3);assert.equal(record.history.entries.length,10);assert.equal(record.history.entries[3].elements[0].content,'3');
 assert.equal(record.history.startLabel,'Starting page');
});
test('corrupt versions, pointers, oversized records and invalid snapshots are rejected',()=>{
 const good=makeHistoryRecord(build(),42,'tab');
 for(const patch of [{version:2},{timestamp:-1},{sourceId:3},{history:{...good.history,index:10}},{history:{...good.history,entries:[]}},{history:{...good.history,entries:Array(11).fill(good.history.entries[0])}},{history:{...good.history,entries:[{elements:null,settings}]}}])assert.equal(parseHistoryRecord(JSON.stringify({...good,...patch}),settings),null);
 assert.equal(parseHistoryRecord('not json',settings),null);
});

test('the oldest saved entry keeps its action name across trimming and repeated refreshes',()=>{
 const record=makeHistoryRecord(build(),42,'tab');
 assert.equal(record.history.startLabel,'Edit text');
 const recovered=parseHistoryRecord(JSON.stringify(record),settings);
 assert.equal(recovered.history.startLabel,'Edit text');
 const edited=reduce(recovered.history,{type:'add-block',element:{...element('new'),id:'new'}});
 const saved=makeHistoryRecord(edited,43,'tab');
 assert.equal(saved.history.startLabel,'Edit text');
 assert.equal(parseHistoryRecord(JSON.stringify(saved),settings).history.startLabel,'Edit text');
});
test('trimmed Add actions keep their name; legacy generic oldest-state names migrate safely',()=>{
 let history=createEditorHistory({elements:[],settings});
 for(let i=0;i<12;i++)history=reduce(history,{type:'add-block',element:{...element(i),id:`item-${i}`}});
 const saved=makeHistoryRecord(history,42,'tab');assert.equal(saved.history.startLabel,'Add text');
 const legacy={...saved,history:{...saved.history,startLabel:'Earlier changes'}};
 const recovered=parseHistoryRecord(JSON.stringify(legacy),settings);
 assert.equal(recovered.history.startLabel,'Edit page');assert.equal(recovered.history.entries.length,10);
 assert.equal(recovered.history.index,9);
});

test('older history keeps Text in page order and skips entries that only edit removed blocks', () => {
  const first = { ...element('First'), id: 'first', parentId: 'layout', name: 'Keep the name', styles: { align: 'left', mobile: { align: 'center' } } };
  const last = { ...element('Last'), id: 'last' };
  const layout = { ...element(''), id: 'layout', category: 'layout', type: 'container' };
  const removed = { ...element('Old button'), id: 'cta', type: 'button' };
  const entries = [
    { elements: [layout, last, first], settings },
    { elements: [layout, last, { ...first, styles: { ...first.styles, tablet: { align: 'right' } } }, removed], settings: { ...settings, seoDescription: 'Old metadata' } },
    { elements: [layout, last, { ...first, content: 'Edited' }, removed], settings },
  ];
  const legacy = { version: 1, timestamp: 42, sourceId: 'old', history: { entries, index: 1 } };
  const recovered = parseHistoryRecord(JSON.stringify(legacy), settings).history;
  assert.equal(recovered.index, 0);
  assert.equal(recovered.entries.length, 2);
  assert.deepEqual(recovered.entries[0].elements.map(({ id }) => id), ['first', 'last']);
  const recoveredFirst = recovered.entries[0].elements[0];
  assert.equal(recoveredFirst.parentId, undefined);
  assert.equal(recoveredFirst.name, first.name);
  assert.deepEqual(recoveredFirst.styles, { align: 'left' });
  assert.equal(recovered.entries[0].settings.seoDescription, undefined);
  assert.equal(reduce(recovered, { type: 'redo' }).entries[1].elements[0].content, 'Edited');
  assert.equal(entries[1].elements[2].parentId, 'layout');
});

test('draft recovery keeps Text under missing or cyclic parents and preserves an empty draft', () => {
  const { readElements } = load('src/app/builder/_builder/persistence/draft-validation.ts');
  const orphan = { ...element('Orphan'), id: 'orphan', parentId: 'missing' };
  const cyclicText = { ...element('Cycle'), id: 'cycle', parentId: 'layout' };
  const layout = { ...element(''), id: 'layout', parentId: 'cycle', category: 'layout', type: 'container' };
  assert.deepEqual(readElements([layout, cyclicText, orphan]).map(({ id }) => id), ['orphan', 'cycle']);
  assert.deepEqual(readElements([layout]), []);
  assert.deepEqual(readElements([]), []);
});

test('Image and Text share a persisted history, including blank and decorative images', () => {
  const blank = { id: 'photo', type: 'image', imageMode: 'url', category: 'media', content: '', styles: {} };
  const image = { ...blank, src: 'https://example.com/photo.jpg', alt: '', caption: '' };
  let history = createEditorHistory({ elements: [element(0)], settings });
  history = reduce(history, { type: 'add-block', element: blank });
  history = reduce(history, { type: 'update', id: image.id, updates: { src: image.src, alt: '', caption: '' }, time: 1 });
  history = reduce(history, { type: 'reorder', sourceId: image.id, targetId: 'text', placement: 'before' });
  const record = makeHistoryRecord(history, 42, 'tab');
  const recovered = parseHistoryRecord(JSON.stringify(record), settings).history;
  assert.deepEqual(recovered.entries[recovered.index].elements, [image, element(0)]);
  assert.deepEqual(recovered.entries[1].elements, [element(0), blank]);
  const previous = reduce(recovered, { type: 'undo' });
  assert.deepEqual(previous.entries[previous.index].elements, [element(0), image]);
});

test('caption typography migrates in older undo states and groups color changes on the caption field', () => {
  const image = {
    id: 'photo', type: 'image', imageMode: 'url', category: 'media', content: '', caption: 'A caption',
    styles: { align: 'right', captionAlign: 'center', captionColor: '#123456' },
  };
  const text = { ...element(0), styles: { color: '#abcdef' } };
  const legacy = createEditorHistory({ elements: [image, text], settings });
  const oldRecord = makeHistoryRecord(legacy, 42, 'tab');
  let history = parseHistoryRecord(JSON.stringify(oldRecord), settings).history;
  for (const [time, color] of [[100, '#111111'], [200, '#222222']]) {
    history = reduce(history, {
      type: 'update', id: image.id, time, updates: { captionTypography: { align: 'center', color } },
    });
  }
  assert.equal(history.entries.length, 2);
  const record = makeHistoryRecord(history, 43, 'tab');
  const recovered = parseHistoryRecord(JSON.stringify(record), settings).history;
  assert.deepEqual(recovered.entries[recovered.index].elements[0].captionTypography, { align: 'center', color: '#222222' });
  const undone = reduce(recovered, { type: 'undo' });
  const [restoredImage, restoredText] = undone.entries[undone.index].elements;
  assert.deepEqual(restoredImage.captionTypography, { align: 'center', color: '#123456' });
  assert.deepEqual(restoredImage.styles, { align: 'right' });
  assert.deepEqual(restoredText, text);
});
