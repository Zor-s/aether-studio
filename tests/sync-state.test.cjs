const fs = require('fs');
const ts = require('typescript');
const vm = require('vm');
const assert = require('node:assert/strict');
const source = ts.transpileModule(fs.readFileSync('src/app/builder/_builder/persistence/use-sync-state.ts','utf8'), {compilerOptions:{target:ts.ScriptTarget.ES2020,module:ts.ModuleKind.CommonJS}}).outputText;
const load=require('./helpers/load-ts.cjs');
const {createEditorHistory,editorHistoryReducer:reduce}=load('src/app/builder/_builder/state/editor-history.ts');
const {HISTORY_STORAGE_KEY}=load('src/app/builder/_builder/persistence/history-persistence.ts');
const settings={seoTitle:'My page',seoDescription:'Hello',customJs:'',faviconUrl:'',themePalette:{iceBlue:'#fff',skyBlue:'#ddd',cyanActive:'#00f',deepTeal:'#555',darkSlate:'#111'},backgroundColor:'#fff',textColor:'#111',fontFamily:'Inter',widthMode:'boxed-md',padding:'space-lg',gap:'space-lg'};
const el = text => [{id:'a',type:'paragraph',content:text,category:'basic',styles:{}}];
let tasks, nextTimer, channels, store, posts, writes, deliveries, deferMessages, nextSourceId;
function reset(){ tasks=new Map();nextTimer=0;channels=[];store=new Map();posts=0;writes=0;deliveries=[];deferMessages=false;nextSourceId=0; }
function tick(){const run=[...tasks.values()];tasks.clear();run.forEach(fn=>fn());}
function createTab(options={}){
 let hooks=[], cursor=0, effects=[],dirty=false,hydrations=0,toasts=0,serializations=0;
 let tab;
 const ownSession=options.session||new Map();
 const windowEvents=new Map(),documentEvents=new Map();
 let editTime=0;
 const props={canvasElements:el('default'),pageSettings:settings,
  setCanvasElements(elements){tab.props={...tab.props,canvasElements:elements};dirty=true},
  setPageSettings(pageSettings){tab.props={...tab.props,pageSettings};dirty=true},
  initializeHistory(elements,pageSettings){hydrations++;tab.props={...tab.props,canvasElements:elements,pageSettings,...(options.withHistory?{editorHistory:reduce(tab.props.editorHistory,{type:'restore',elements,settings:pageSettings})}:{})};dirty=true},
  restoreHistory(history){hydrations++;const current=history.entries[history.index];tab.props={...tab.props,editorHistory:history,canvasElements:current.elements,pageSettings:current.settings};dirty=true},
  showToast(){toasts++}};
 if(options.withHistory)props.editorHistory=createEditorHistory({elements:props.canvasElements,settings});
 const react={
  useRef(value){const i=cursor++; return hooks[i]??(hooks[i]={current:value})},
  useEffect(fn,deps){const i=cursor++;const old=hooks[i];if(!old||deps.some((d,n)=>d!==old.deps[n])) effects.push(()=>{old?.cleanup?.();hooks[i]={deps,cleanup:fn()}})}
 };
 class Channel {constructor(){if(options.channelThrows)throw Error('unavailable');channels.push(this);this.closed=false}
  postMessage(data){posts++;for(const channel of channels) if(channel!==this&&!channel.closed){const deliver=()=>{channel.onmessage?.({data});channel.flush?.()};if(deferMessages)deliveries.push(deliver);else deliver()}}
  close(){this.closed=true}}
 const localStorage={getItem(k){if(options.storageThrows)throw Error('denied');return store.get(k)??null},setItem(k,v){if(options.storageThrows)throw Error('denied');if(options.historyStorageThrows&&k===HISTORY_STORAGE_KEY)throw Error('quota');writes++;store.set(k,v)}};
 const context={crypto:{randomUUID:()=>options.sourceId || `tab-${++nextSourceId}`},JSON:{...JSON,parse:JSON.parse,stringify(...args){serializations++;return JSON.stringify(...args)}},exports:{},require(name){if(name==='react')return react;if(name.startsWith('./'))return load('src/app/builder/_builder/persistence/'+name.slice(2));throw Error(name)},localStorage,sessionStorage:{getItem:k=>ownSession.get(k)??null,setItem:(k,v)=>ownSession.set(k,v)},window:{addEventListener:(name,fn)=>windowEvents.set(name,fn),removeEventListener:name=>windowEvents.delete(name)},document:{visibilityState:'visible',addEventListener:(name,fn)=>documentEvents.set(name,fn),removeEventListener:name=>documentEvents.delete(name)},BroadcastChannel:options.noChannel?undefined:Channel,setTimeout(fn){tasks.set(++nextTimer,fn);return nextTimer},clearTimeout(id){tasks.delete(id)},Date:options.fixedTime === undefined ? Date : class extends Date {static now(){return options.fixedTime}}};
 vm.createContext(context);vm.runInContext(source,context);
 tab={props,flush(){let loops=0;do{assert.ok(loops++<10,'render loop');dirty=false;cursor=0;effects=[];context.exports.useSyncState(tab.props);effects.forEach(fn=>fn());}while(dirty);for(const channel of channels)if(!channel.flush)channel.flush=tab.flush},edit(text){if(options.withHistory){tab.action({type:'update',id:'a',updates:{content:text},time:++editTime*1000});return;}tab.props={...tab.props,canvasElements:el(text)};tab.flush()},action(action){const editorHistory=reduce(tab.props.editorHistory,action);const current=editorHistory.entries[editorHistory.index];tab.props={...tab.props,editorHistory,canvasElements:current.elements,pageSettings:current.settings};tab.flush()},exit(){windowEvents.get('pagehide')?.()},session:ownSession,message(data){const own=channels.find(c=>c.flush===tab.flush&&!c.closed);own.onmessage({data});tab.flush()},unmount(){hooks.forEach(h=>h.cleanup?.())},get serializations(){return serializations},get hydrations(){return hydrations},get toasts(){return toasts}};
 tab.flush();return tab;
}
reset();store.set('aether_canvas_elements',JSON.stringify(el('saved')));store.set('aether_page_settings',JSON.stringify(settings));store.set('aether_canvas_timestamp','100');
const a=createTab(),b=createTab();tick();assert.equal(posts,0);assert.equal(writes,0);assert.equal(a.props.canvasElements[0].content,'saved');
const beforeTyping=a.serializations;a.edit('l');a.edit('lo');a.edit('local edit');assert.equal(a.serializations,beforeTyping,'typing serialized before debounce');tick();assert.equal(posts,1);assert.equal(b.props.canvasElements[0].content,'local edit');tick();assert.equal(posts,1,'remote update echoed');assert.equal(tasks.size,0);assert.equal(a.serializations,beforeTyping+2,'save serialized duplicate payloads');
const before=b.hydrations;
for(const data of [null,{}, {type:'STATE_MUTATED',elements:null,settings,timestamp:Date.now()+100}, {type:'STATE_MUTATED',elements:el('old'),settings,timestamp:1}, {type:'STATE_MUTATED',elements:el('bad'),settings,timestamp:Infinity}]) b.message(data);
assert.equal(b.hydrations,before);assert.equal(b.props.canvasElements[0].content,'local edit');
b.props={...b.props,initializeHistory:b.props.initializeHistory.bind(null),showToast(){}};b.flush();assert.equal(b.hydrations,before,'callback identity triggered rehydration');
a.edit('pending');a.unmount();tick();assert.equal(posts,2,'unmount did not flush the pending page');b.unmount();
console.log('PASS saved hydration does not write defaults; two tabs have no echo; one edit broadcasts once; invalid/stale messages ignored; callback changes do not reset; unmount flushes pending edits');
reset();const offline=createTab({noChannel:true});offline.edit('offline saved');tick();assert.equal(JSON.parse(store.get('aether_canvas_elements'))[0].content,'offline saved');assert.equal(posts,0);offline.unmount();
reset();const unavailable=createTab({channelThrows:true});unavailable.edit('persist despite channel constructor');tick();assert.equal(writes,4);unavailable.unmount();
reset();const blocked=createTab({storageThrows:true});blocked.edit('one');tick();blocked.edit('two');tick();assert.equal(blocked.toasts,1);assert.equal(posts,2);blocked.unmount();
console.log('PASS unavailable/restricted BroadcastChannel preserves local saving; blocked storage does not crash and warns once while tab sync remains available');

reset();const revert=createTab();const baselineElements=revert.props.canvasElements;const baselineSettings=revert.props.pageSettings;const startCount=revert.serializations;revert.edit('temporary');revert.props={...revert.props,canvasElements:baselineElements,pageSettings:baselineSettings};revert.flush();tick();assert.equal(posts,0);assert.equal(writes,0);assert.equal(revert.serializations,startCount,'reference revert serialized');
revert.edit('temporary');revert.props={...revert.props,canvasElements:el('default'),pageSettings:{...settings}};revert.flush();assert.equal(revert.serializations,startCount);tick();assert.equal(posts,0,'equal-value revert broadcast');assert.equal(writes,0,'equal-value revert wrote');revert.unmount();
console.log('PASS rapid edits serialize only after debounce; inbound/reference reversions skip serialization; equal-value net edits do not write or broadcast');

// BroadcastChannel delivers asynchronously: both tabs can save before hearing each other.
for (const reverseDelivery of [false,true]) {
 reset();deferMessages=true;const fixedTime=12345;
 const winner=createTab({sourceId:'tab-z',fixedTime}),loser=createTab({sourceId:'tab-a',fixedTime});
 winner.edit('winner');loser.edit('loser');tick();
 assert.equal(posts,2);assert.equal(JSON.parse(store.get('aether_canvas_elements'))[0].content,'loser','test must exercise losing last write');
 const queue=deliveries.splice(0);if(reverseDelivery)queue.reverse();queue.forEach(deliver=>deliver());tick();
 assert.equal(winner.props.canvasElements[0].content,'winner');assert.equal(loser.props.canvasElements[0].content,'winner');
 assert.equal(JSON.parse(store.get('aether_canvas_elements'))[0].content,'winner','storage did not converge to tie winner');
 assert.equal(store.get('aether_canvas_source_id'),'tab-z');assert.equal(posts,2,'tie convergence echoed');assert.equal(tasks.size,0);
 // Old senders have no source ID; their newer timestamps remain compatible.
 loser.message({type:'STATE_MUTATED',elements:el('legacy'),settings,timestamp:fixedTime+1});
 assert.equal(loser.props.canvasElements[0].content,'legacy');
 const restored=loser.hydrations;loser.message({type:'STATE_MUTATED',elements:el('invalid source'),settings,timestamp:fixedTime+2,sourceId:123});assert.equal(loser.hydrations,restored);
 loser.edit('newer local edit');tick();deliveries.splice(0).forEach(deliver=>deliver());tick();
 assert.equal(winner.props.canvasElements[0].content,'newer local edit');assert.equal(loser.props.canvasElements[0].content,'newer local edit');assert.equal(posts,3);
 winner.unmount();loser.unmount();
}
console.log('PASS simultaneous same-millisecond edits converge deterministically in either delivery order, including persisted winner; legacy senders remain compatible and newer edits win without echo');

reset();
const persistent=createTab({withHistory:true});
for(let i=1;i<=15;i++){persistent.edit(`step-${i}`);tick();}
assert.equal(persistent.props.editorHistory.entries.length,16,'live history was capped');
assert.equal(JSON.parse(store.get(HISTORY_STORAGE_KEY)).history.entries.length,10);
persistent.action({type:'settings',updates:{seoTitle:'Latest title'},time:20000});
persistent.exit(); // No timer tick: refresh must synchronously flush the last change.
assert.equal(JSON.parse(store.get(HISTORY_STORAGE_KEY)).history.entries.at(-1).settings.seoTitle,'Latest title');
const session=persistent.session;persistent.unmount();
const reloaded=createTab({withHistory:true,session});
assert.equal(reloaded.props.editorHistory.entries.length,10);
assert.equal(reloaded.props.editorHistory.index,9);
assert.equal(reloaded.props.editorHistory.startLabel,'Edit text');
assert.equal(reloaded.props.pageSettings.seoTitle,'Latest title');
reloaded.action({type:'undo'});assert.equal(reloaded.props.pageSettings.seoTitle,settings.seoTitle);
reloaded.action({type:'undo'});assert.equal(reloaded.props.canvasElements[0].content,'step-14');
reloaded.exit();reloaded.unmount();
const undoneReload=createTab({withHistory:true,session});
assert.equal(undoneReload.props.canvasElements[0].content,'step-14');
assert.equal(undoneReload.props.editorHistory.index,7);
undoneReload.action({type:'redo'});assert.equal(undoneReload.props.canvasElements[0].content,'step-15');
undoneReload.action({type:'update',id:'a',updates:{content:'new branch'},time:50000});
assert.equal(undoneReload.props.editorHistory.index,undoneReload.props.editorHistory.entries.length-1);
undoneReload.exit();undoneReload.unmount();
console.log('PASS unlimited session history; ten persisted states; immediate refresh flush; page-settings undo; restored redo position; branch truncation');

reset();
const author=createTab({withHistory:true,sourceId:'author'});
const viewer=createTab({withHistory:true,sourceId:'viewer'});
author.edit('one');tick();author.edit('two');tick();
assert.equal(author.props.editorHistory.entries.length,3);
assert.equal(viewer.props.editorHistory.entries.length,1,'external page was added to local undo');
assert.equal(JSON.parse(store.get(HISTORY_STORAGE_KEY)).history.entries.length,3,'receiver overwrote author history');
const authorSession=author.session,viewerSession=viewer.session;author.unmount();viewer.unmount();
const authorReload=createTab({withHistory:true,session:authorSession});
const viewerReload=createTab({withHistory:true,session:viewerSession});
assert.equal(authorReload.props.editorHistory.entries.length,3);
assert.equal(viewerReload.props.editorHistory.entries.length,1);
assert.equal(posts,2,'history recovery rebroadcast the document');
authorReload.unmount();viewerReload.unmount();
console.log('PASS each tab retains its own history; incoming edits establish a safe baseline; sender history survives; hydration does not echo');

reset();store.set(HISTORY_STORAGE_KEY,'{damaged json');store.set('aether_canvas_elements',JSON.stringify(el('legacy recovered')));
const legacyRecovery=createTab({withHistory:true});assert.equal(legacyRecovery.props.canvasElements[0].content,'legacy recovered');assert.equal(legacyRecovery.props.editorHistory.entries.length,1);legacyRecovery.unmount();
reset();const quota=createTab({withHistory:true,historyStorageThrows:true});quota.edit('kept despite history quota');tick();
assert.equal(JSON.parse(store.get('aether_canvas_elements'))[0].content,'kept despite history quota');assert.equal(quota.toasts,1);
const quotaSession=quota.session;quota.unmount();const sessionRecovery=createTab({withHistory:true,session:quotaSession});assert.equal(sessionRecovery.props.editorHistory.entries.length,2);sessionRecovery.unmount();
console.log('PASS corrupt history falls back to legacy drafts; history quota preserves page saving and warns; session storage remains a recovery fallback');

for(const reverse of [false,true]) {
 reset();deferMessages=true;
 const win=createTab({withHistory:true,sourceId:'tab-z',fixedTime:12345}),lose=createTab({withHistory:true,sourceId:'tab-a',fixedTime:12345});
 win.edit('winner');lose.edit('loser');tick();
 const messages=deliveries.splice(0);if(reverse)messages.reverse();messages.forEach(fn=>fn());tick();
 const recovery=JSON.parse(store.get(HISTORY_STORAGE_KEY));
 assert.equal(recovery.sourceId,'tab-z');assert.equal(recovery.history.entries.length,2);
 assert.equal(recovery.history.entries[recovery.history.index].elements[0].content,'winner');
 win.unmount();lose.unmount();
 const reopened=createTab({withHistory:true});assert.equal(reopened.props.canvasElements[0].content,'winner');assert.equal(reopened.props.editorHistory.entries.length,2);reopened.unmount();
}
console.log('PASS simultaneous tab edits repair both page and history to the same deterministic winning version');

reset();const equalIncoming=createTab({withHistory:true,sourceId:'local'});
equalIncoming.edit('temporary');tick();equalIncoming.action({type:'undo'});
// Undo has not reached its debounce yet; an equal external page must preserve local undo/redo.
equalIncoming.message({type:'STATE_MUTATED',elements:el('default'),settings,timestamp:Date.now()+100000,sourceId:'external'});
assert.equal(equalIncoming.props.editorHistory.entries.length,2);
assert.equal(equalIncoming.props.editorHistory.index,0);
const ownCache=JSON.parse(equalIncoming.session.get(HISTORY_STORAGE_KEY));
assert.equal(ownCache.sourceId,'external');assert.equal(ownCache.history.entries.length,2);
assert.equal(tasks.size,0);equalIncoming.unmount();
console.log('PASS an equal incoming page preserves and versions tab-local history even with an Undo save pending');
