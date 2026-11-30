import { readFileSync, existsSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import vm from 'node:vm';
import test from 'node:test';
import assert from 'node:assert/strict';
const dir=path.dirname(fileURLToPath(import.meta.url));
const html=readFileSync(path.join(dir,'index.html'),'utf8');
const script=html.match(/<script>([\s\S]*)<\/script>/)?.[1]||'';
test('prototype has the new settings integration entry and prompt source copy',()=>{assert.match(html,/智能体集成/);assert.match(html,/npx hyperbdr-agent-kit install/);assert.match(html,/sl_agent_/);assert.match(html,/只显示一次/);assert.match(html,/--api-key/);assert.doesNotMatch(html,/npx skills add hyperbdr/);assert.doesNotMatch(html,/安装 HyperBDR skills/);});
test('prototype includes creation, one-time reveal, toggle and delete controls',()=>{assert.match(html,/id="new"/);assert.match(html,/id="submit"/);assert.match(html,/id="created"/);assert.match(html,/data-toggle/);assert.match(html,/data-delete/);assert.match(html,/confirmDisable/);assert.match(html,/confirmDelete/);assert.match(html,/全部禁用/);});
test('all static assets resolve and script parses',()=>{
 new vm.Script(script);
 for(const m of html.matchAll(/(?:src|href)="(assets\/[^"]+)"/g))assert.ok(existsSync(path.join(dir,m[1])),m[1]);
 const metadata=JSON.parse(readFileSync(path.join(dir,'prototype.json'),'utf8'));
 assert.ok(typeof metadata.thumbnail==='string'&&metadata.thumbnail.length>0,'prototype.json must declare a thumbnail');
 assert.ok(existsSync(path.join(dir,metadata.thumbnail)),`Missing configured thumbnail: ${metadata.thumbnail}`);
});

test('shared shell and controls follow the newmuse geometry',()=>{
 assert.match(html,/--font:-apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,"Helvetica Neue",Helvetica,Arial,"PingFang SC"/);
 assert.match(html,/\.body\{display:flex;height:calc\(100vh - 56px\)/);
 assert.match(html,/\.agent-side a\.child\{padding-left:26px;font-size:14px/);
 assert.match(html,/\.primary\{display:inline-flex;align-items:center;justify-content:center;gap:4px;height:36px/);
 assert.match(html,/\.mh\{padding:24px 24px 0/);
 assert.doesNotMatch(html,/<i class="icon">|font:13px.*Consolas|background:linear-gradient/);
});

const referenceNow=Date.parse('2026-11-17T12:00:00+08:00');
function modelSetup(){const context=vm.createContext({Date});const code=script.match(/\/\* TOKEN_MODEL_START \*\/([\s\S]*?)\/\* TOKEN_MODEL_END \*\//)[1];vm.runInContext(code+';globalThis.Store=TokenStore;globalThis.state=tokenStatus;',context);return{store:new context.Store(),context};}
test('enable/disable preserves metadata and does not extend expiry',()=>{const {store,context}=modelSetup();const t=store.find(1),expiry=t.e,prefix=t.p;assert.equal(store.toggle(1,referenceNow),true);assert.equal(t.s,'disabled');assert.equal(store.toggle(1,referenceNow),true);assert.equal(t.s,'active');assert.equal(t.e,expiry);assert.equal(t.p,prefix);assert.equal(context.state(t,referenceNow),'active');});
test('expiry takes precedence over enabled state and expired tokens cannot be enabled',()=>{const {store,context}=modelSetup();const t=store.find(4);assert.equal(context.state(t,referenceNow),'expired');assert.equal(store.toggle(4,referenceNow),false);t.s='disabled';assert.equal(store.toggle(4,referenceNow),false);assert.equal(context.state(t,referenceNow),'expired');});
test('deletion removes only the target token and cannot be toggled back',()=>{const {store}=modelSetup();assert.equal(store.delete(1),true);assert.equal(store.find(1),undefined);assert.equal(store.toggle(1,referenceNow),false);assert.equal(store.records.length,3);assert.ok(store.find(2));assert.equal(store.delete(1),false);});
test('bulk disable changes only currently enabled, unexpired tokens',()=>{const {store}=modelSetup();assert.equal(store.disable([1,2,3,4],referenceNow),2);assert.equal(store.find(1).s,'disabled');assert.equal(store.find(2).s,'disabled');assert.equal(store.find(3).s,'disabled');assert.equal(store.find(4).s,'active');});
test('new tokens store only a masked prefix and use GMT+08 timestamps',()=>{const {store}=modelSetup();const raw='hbd_pat_'+'a'.repeat(64),t=store.create({n:'Agent',d:'demo',days:30},raw,referenceNow);assert.equal(t.c,'2026-11-17 12:00:00');assert.equal(t.e,'2026-12-17 12:00:00');assert.equal(t.p,raw.slice(0,13)+'...');assert.ok(!JSON.stringify(store.records).includes(raw));assert.throws(()=>store.create({n:'',d:'',days:30},raw,referenceNow));assert.throws(()=>store.create({n:'demo',d:'',days:0},raw,referenceNow));});
function uiSetup(access=false,beforeStartup=''){
 const handlers={},nodes=new Map(),copied=[];let document;
 function element(id){if(!nodes.has(id))nodes.set(id,{id,hidden:['create','created','confirm','toast','auditDetail','tokenMoreMenu','promptTokenDropdown','promptTokenNoMatch','promptTokenClear'].includes(id),value:id==='days'?'30':'',textContent:'',innerHTML:'',disabled:false,isConnected:true,dataset:{},style:{},attributes:{},setAttribute(name,value){this.attributes[name]=String(value);},classList:{values:new Set(),toggle(name,force){const on=force===undefined?!this.values.has(name):force;on?this.values.add(name):this.values.delete(name);return on;},contains(name){return this.values.has(name);}},focus(){document.activeElement=this;},click(){if(this.onclick)this.onclick({});},querySelector(){return element('confirmationCancel');},querySelectorAll(){return[];},getClientRects(){return[{}];}});return nodes.get(id);}
 const fake={querySelector:()=>({querySelector:()=>element('fake'),querySelectorAll:()=>[],innerHTML:'',textContent:''}),querySelectorAll:()=>[]};document={getElementById:element,querySelector:()=>fake,querySelectorAll:()=>[],documentElement:{},body:{style:{}},activeElement:null,addEventListener(type,fn){const previous=handlers[type];handlers[type]=previous?e=>{previous(e);fn(e);}:fn;}};
 const context=vm.createContext({window:{__TEST__:true,addEventListener(){},AGENT_MESSAGES:{zh:{statuses:{active:'active',disabled:'disabled',expired:'expired'},confirmDisableAllLead:'{n}',confirmDisableLead:'{name}',confirmEnableLead:'{name}',confirmDeleteLead:'{name}',confirmDisableBody:'body',confirmEnableBody:'body',confirmDisableNote:'note',confirmEnableNote:'note',confirmDeleteBody:'body',confirmDeleteNote:'danger',confirmCreateLead:'policy',confirmCreateBody:'body',confirmCreateNote:'note',name:'Name',expiry:'Expiration',expiryAt:'Expiration',actions:{enable:'enable',disable:'disable',delete:'delete',cannotEnable:'cannotEnable'},count:(n,a)=>String(n)},en:{statuses:{active:'active',disabled:'disabled',expired:'expired'},confirmDisableAllLead:'{n}',confirmDisableLead:'{name}',confirmEnableLead:'{name}',confirmDeleteLead:'{name}',confirmDisableBody:'body',confirmEnableBody:'body',confirmDisableNote:'note',confirmEnableNote:'note',confirmDeleteBody:'body',confirmDeleteNote:'danger',confirmCreateLead:'policy',confirmCreateBody:'body',confirmCreateNote:'note',name:'Name',expiry:'Expiration',expiryAt:'Expiration',actions:{enable:'enable',disable:'disable',delete:'delete',cannotEnable:'cannotEnable'},count:(n,a)=>String(n)}},AgentI18n:{language:'zh',t:(k)=>k,toggle(){}}},document,Date:class extends Date{constructor(...args){super(...(args.length?args:[referenceNow]));}static now(){return referenceNow;}},Uint8Array,crypto:{getRandomValues(arr){arr.fill(13);return arr;}},navigator:{clipboard:{writeText:async value=>{copied.push(value);}}},setTimeout(){return 1;},clearTimeout(){},setInterval(){}});
 const dictionary=vm.createContext({window:{}});vm.runInContext(readFileSync(path.join(dir,'translations.js'),'utf8'),dictionary);for(const language of ['zh','en'])context.window.AGENT_MESSAGES[language].list=dictionary.window.AGENT_MESSAGES[language].list;
 vm.runInContext(script.replace('const store=new TokenStore(),$=id=>document.getElementById(id);','const store=new TokenStore(),$=id=>document.getElementById(id);'+beforeStartup),context);if(access)vm.runInContext(readFileSync(path.join(dir,'translations.js'),'utf8'),context);
 const click=(attr,id)=>handlers.click({target:{closest(selector){if(selector===attr)return{id,disabled:false,dataset:attr==='[data-prompt-token]'?{promptToken:id}:attr==='[data-token-page]'?{tokenPage:id}:attr==='[data-audit-page]'?{auditPage:id}:attr==='[data-audit-detail]'?{auditDetail:id}:attr==='[data-close]'?{close:id}:attr==='[data-toggle]'?{toggle:id}:{delete:id}};return null;}}});
 const selectToken=(id,checked)=>handlers.change({target:{closest:selector=>selector==='[data-token-select]'?{checked,dataset:{tokenSelect:String(id)}}:null}});
 return{element,context,click,selectToken,copyPrompt:()=>{handlers.click({target:{closest:s=>s==='#copyPrompt'?element('copyPrompt'):null}});return copied.at(-1);},dispatchClick:target=>handlers.click({target}),key:e=>handlers.keydown({...e,preventDefault(){}})};
}
test('disable and delete require confirmation; cancel does not mutate rows',()=>{const {element,click}=uiSetup();const before=element('rows').innerHTML;click('[data-toggle]',1);assert.equal(element('confirm').hidden,false);assert.match(element('confirmCopy').innerHTML,/production-cli/);assert.equal(element('rows').innerHTML,before);click('[data-close]','confirm');assert.equal(element('rows').innerHTML,before);element('confirmOk').onclick();assert.equal(element('rows').innerHTML,before);click('[data-toggle]',1);element('confirmOk').onclick();assert.match(element('rows').innerHTML,/<td class="disabled">/);const after=element('rows').innerHTML;click('[data-delete]',1);assert.match(element('confirmCopy').innerHTML,/danger/);assert.equal(element('rows').innerHTML,after);element('confirmOk').onclick();assert.ok(!element('rows').innerHTML.includes('production-cli'));});
test('create confirmation previews policy, cancellation preserves draft, and raw token is cleared on closing',()=>{const {element,click,key}=uiSetup();element('new').onclick();element('name').value='Agent';element('desc').value='description';element('days').value='30';const before=element('rows').innerHTML;element('submit').onclick();assert.match(element('confirmCopy').innerHTML,/30 天/);assert.match(element('confirmCopy').innerHTML,/2026-12-17 12:00:00/);key({key:'Escape'});assert.equal(element('confirm').hidden,true);assert.equal(element('create').hidden,false);assert.equal(element('name').value,'Agent');assert.equal(element('rows').innerHTML,before);element('submit').onclick();element('confirmOk').onclick();assert.equal(element('created').hidden,false);const raw=element('outToken').textContent;assert.ok(raw.startsWith('sl_agent_'));assert.equal(raw.length,73);assert.ok(!element('rows').innerHTML.includes(raw));click('[data-close]','created');assert.equal(element('outToken').textContent,'');});
test('bulk disable cancellation and empty-list rendering are safe',()=>{const {element,click}=uiSetup();const before=element('rows').innerHTML;element('all').onclick();assert.match(element('confirmCopy').innerHTML,/2/);click('[data-close]','confirm');assert.equal(element('rows').innerHTML,before);for(const id of [1,2,3,4]){click('[data-delete]',id);element('confirmOk').onclick();}assert.match(element('rows').innerHTML,/暂无符合条件的接口密钥/);assert.equal(element('all').disabled,true);});

test('token table omits the recent-use column',()=>{assert.doesNotMatch(html,/最近使用/);assert.doesNotMatch(html.slice(html.indexOf('function renderTokens()'),html.indexOf('function renderTokenLanguage()')),/\bt\.u\b/);});

test('bilingual assets and language sources are wired',()=>{assert.match(html,/translations\.js/);assert.match(html,/i18n\.js/);assert.ok(existsSync(path.join(dir,'translations.js')));assert.ok(existsSync(path.join(dir,'i18n.js')));const messages=readFileSync(path.join(dir,'translations.js'),'utf8');assert.match(messages,/Global Settings/);assert.match(messages,/language:/);assert.match(messages,/Agent Integration/);assert.match(messages,/全局设置/);});
test('English copy covers confirmation and token action vocabulary',()=>{const messages=readFileSync(path.join(dir,'translations.js'),'utf8');for(const text of ['Confirm ApiKey Creation','Confirm Disable ApiKey','Confirm Enable ApiKey','Confirm Delete ApiKey','Enable','Disable','Delete','ApiKey shown only once'])assert.ok(messages.includes(text),text);});

test('agent integration is a first-level module with separate submenu pages',()=>{assert.match(html,/class="agent-side"/);assert.match(html,/id="navAgent"/);assert.match(html,/id="navTokens"/);assert.match(html,/id="navAudit"/);assert.match(html,/id="agentPage"/);assert.match(html,/id="tokenPage"/);assert.match(html,/#token-management/);assert.doesNotMatch(html,/id="pageTab"/);assert.doesNotMatch(html,/class="tabs"/);});

test('agent page can select a token and generate an installation prompt',()=>{assert.match(html,/id="promptToken"/);assert.match(html,/id="generatePrompt"/);assert.match(html,/npx hyperbdr-agent-kit install/);assert.match(html,/--api-key/);assert.match(html,/接口密钥编号/);assert.match(html,/promptCopied/);});


test('single-column pages use full-width containers without horizontal overflow',()=>{assert.match(html,/body\{min-width:0;/);assert.match(html,/\.token-card\{width:100%/);});


test('access audit has exactly the requested eight columns and detail drawer',()=>{
 const header=html.match(/<table class="audit-table">[\s\S]*?<thead>([\s\S]*?)<\/thead>/)[1];
 assert.deepEqual([...header.matchAll(/<th>(.*?)<\/th>/g)].map(m=>m[1]),['访问时间','使用接口密钥','来源 IP','请求方法','请求接口','状态码','耗时','操作']);
 for(const id of ['auditToken','auditResult','auditSearch','auditRows','auditPrev','auditNext'])assert.ok(html.includes(`id="${id}"`));
 assert.match(html,/audit-drawer-mask/);assert.match(html,/data-audit-detail/);assert.match(html,/colspan="8"/);assert.doesNotMatch(html,/id="auditAction"/);
});
function accessSetup(){const c=vm.createContext({Date});const model=script.match(/\/\* ACCESS_MODEL_START \*\/([\s\S]*?)\/\* ACCESS_MODEL_END \*\//)[1];vm.runInContext(model+';globalThis.fixtures=accessFixtures;globalThis.filter=filterAccess;globalThis.page=accessPage;globalThis.status=accessStatusClass;globalThis.related=relatedAccessEvents',c);return c;}
const defaultAccessState={token:'all',result:'all',search:'',page:1,pageSize:10};
test('access fixtures cover methods, missing responses, IPv6 and token metadata fallback without secrets',()=>{
 const c=accessSetup(),records=c.fixtures();assert.equal(records.length,16);assert.ok(records.some(r=>r.method==='DELETE'));assert.ok(records.some(r=>r.remote_ip.includes(':')));assert.ok(records.some(r=>r.http_status===null));assert.ok(records.some(r=>r.duration_ms===0));assert.ok(records.some(r=>r.access_token_id==='token-archived-007'));assert.ok(!JSON.stringify(records).includes('sl_agent_'));assert.ok(!records.some(r=>r.action==='created'));
});
test('access filtering combines token, result and IP only before pagination',()=>{
 const c=accessSetup(),r=c.fixtures();assert.equal(c.filter(r,{...defaultAccessState,token:'2',result:'failed',search:'172.16.10.2'}).length,2);assert.equal(c.filter(r,{...defaultAccessState,search:'production-cli'}).length,0);assert.equal(c.filter(r,{...defaultAccessState,search:'2001:db8'}).length,1);assert.equal(c.filter(r,{...defaultAccessState,result:'unknown'}).length,1);
});
test('access pagination is bounded and ordered by occurrence time descending',()=>{
 const c=accessSetup(),r=c.fixtures();const first=c.page(r,defaultAccessState),last=c.page(r,{...defaultAccessState,page:2});assert.equal(first.items.length,10);assert.equal(first.total,12);assert.equal(last.items.length,2);assert.equal(first.items[0].id,'access-01');assert.equal(c.page(r,{...defaultAccessState,page:99}).page,2);const empty=c.page(r,{...defaultAccessState,search:'no-match',page:99});assert.equal(empty.total,0);assert.equal(empty.page,1);assert.equal(empty.pages,1);
});
test('HTTP codes are not conflated with related task completion',()=>{
 const c=accessSetup();assert.equal(c.status(null),'missing');assert.equal(c.status(403),'client-error');assert.equal(c.status(503),'server-error');assert.equal(c.status(202),'ok');const r=c.fixtures().find(r=>r.http_status===202);assert.equal(c.related[r.trace_id].at(-1).result,'failed');assert.equal(c.fixtures().find(r=>r.id==='access-07').trace_id,null);
});
test('access translations have identical bilingual contracts',()=>{
 const c=vm.createContext({window:{}});vm.runInContext(readFileSync(path.join(dir,'translations.js'),'utf8'),c);const {zh,en}=c.window.AGENT_MESSAGES;assert.equal(zh.access.headers.length,8);assert.equal(en.access.headers.length,8);assert.deepEqual(Object.keys(zh.access).sort(),Object.keys(en.access).sort());assert.match(en.access.noTrace,/Trace ID/);assert.match(en.access.warning,/do not confirm/);
});

test('access view handlers paginate, reset, filter, and escape detail text',()=>{
 const {element,click,key,context}=uiSetup(true);
 element('auditReset').onclick();assert.equal(element('auditCount').textContent,'共 12 条访问记录');element('auditNext').onclick();assert.equal(element('auditPageNumber').textContent,'2 / 2');assert.match(element('auditRows').innerHTML,/0?18 ms/);element('auditSearch').value='2001:db8';element('auditSearch').oninput();assert.equal(element('auditPageNumber').textContent,'1 / 1');assert.equal(element('auditCount').textContent,'共 1 条访问记录');
 click('[data-audit-detail]','access-02');assert.equal(element('auditDetail').hidden,false);assert.match(element('auditDetailCopy').innerHTML,/恢复任务执行失败/);assert.match(element('auditDetailCopy').innerHTML,/202/);assert.ok(!element('auditDetailCopy').innerHTML.includes('sl_agent_'));key({key:'Escape'});assert.equal(element('auditDetail').hidden,true);
 click('[data-audit-detail]','access-07');assert.match(element('auditDetailCopy').innerHTML,/未记录 Trace ID/);click('[data-close]','auditDetail');
 // Untrusted search input is never rendered as HTML and unmatched results retain the 8-column empty state.
 element('auditSearch').value='<img src=x onerror=alert(1)>';element('auditSearch').oninput();assert.match(element('auditRows').innerHTML,/colspan="8"/);assert.ok(!element('auditRows').innerHTML.includes('<img'));element('auditReset').onclick();
 context.window.AgentI18n.language='en';element('auditResult').value='unknown';element('auditResult').onchange();assert.equal(element('auditCount').textContent,'1 access record');
});


test('list layout matches newmuse toolbars and inset custom tables',()=>{
 assert.match(html,/class="token-card-title" hidden/);
 assert.match(html,/\.audit-filters\{display:flex;justify-content:flex-end/);
 assert.match(html,/\.table-wrap\{overflow:auto;width:100%/);
 assert.match(html,/\.tokens th,\.audit-table th\{[^}]*font-size:14px/);
 assert.match(html,/\.tokens,\.audit-table\{[^}]*font-size:12px/);
 assert.match(html,/id="auditPageCurrent"/);
 assert.match(html,/assets\/select-arrow.svg/);
});

test('clipboard success waits for the write and failures use an error message',async()=>{
 const body=script.slice(script.indexOf('async function copyText(value,success){'),script.indexOf("$('copyToken').onclick="));
 const events=[];let finish;
 const context=vm.createContext({document:{activeElement:null},navigator:{clipboard:{writeText:()=>new Promise(resolve=>{finish=resolve;})}},toast:(...args)=>events.push(args),msg:()=> 'copy failed'});
 vm.runInContext(body+';globalThis.copy=copyText;',context);
 const copying=context.copy('mock-secret','copied');assert.equal(events.length,0);finish();await copying;assert.equal(events[0][0],'copied');
 context.navigator.clipboard.writeText=async()=>{throw new Error('denied')};await context.copy('mock-secret','copied');assert.equal(events[1][1],'error');
 assert.doesNotMatch(script,/\$\('copyPrompt'\)\.onclick=/);
});


test('token list supports tenant-style search, status filtering and bounded pagination',()=>{
 const {store,context}=modelSetup(),state={searchType:'name',search:'PRODUCTION',status:'all',page:1,pageSize:10};
 assert.equal(context.tokenPage(store.records,state,referenceNow).total,1);
 assert.equal(context.tokenPage(store.records,{...state,searchType:'prefix',search:'zQ2a'},referenceNow).items[0].id,3);
 assert.equal(context.tokenPage(store.records,{...state,searchType:'status',status:'expired'},referenceNow).items[0].id,4);
 assert.equal(context.tokenPage(store.records,{...state,searchType:'status',status:'active'},referenceNow).total,2);
 assert.equal(context.tokenPage(store.records,{...state,search:'',pageSize:2,page:99},referenceNow).page,2);
 assert.equal(context.tokenPage(store.records,{...state,search:'<img src=x>'},referenceNow).total,0);
});

test('token selection enables only valid bulk actions and still requires confirmation',()=>{
 const {element,selectToken,click}=uiSetup();selectToken(1,true);selectToken(4,true);
 assert.equal(element('tokenSelected').textContent,'已选 2 条');assert.equal(element('tokenBulkEnable').disabled,true);assert.equal(element('tokenBulkDisable').disabled,false);
 const before=element('rows').innerHTML;element('tokenBulkDisable').onclick();assert.equal(element('confirm').hidden,false);assert.match(element('confirmCopy').innerHTML,/production-cli/);assert.doesNotMatch(element('confirmCopy').innerHTML,/temporary-test/);assert.equal(element('rows').innerHTML,before);
 click('[data-close]','confirm');assert.equal(element('rows').innerHTML,before);element('tokenBulkDisable').onclick();element('confirmOk').onclick();assert.equal(element('tokenBulkDisable').disabled,true);assert.equal(element('tokenBulkEnable').disabled,false);
 element('tokenBulkDelete').onclick();click('[data-close]','confirm');assert.match(element('rows').innerHTML,/production-cli/);element('tokenBulkDelete').onclick();element('confirmOk').onclick();assert.doesNotMatch(element('rows').innerHTML,/production-cli|temporary-test/);assert.equal(element('tokenSelected').textContent,'已选 0 条');
});

test('DR and failback are distinct audit scopes before filtering and pagination',()=>{
 const c=accessSetup(),all=c.fixtures(),dr=c.filter(all,defaultAccessState),back=c.filter(all,{...defaultAccessState,scene:'breakBack'});
 assert.equal(dr.length,12);assert.equal(back.length,4);assert.ok(back.every(r=>r.scene==='breakBack'));assert.ok(!dr.some(r=>back.some(b=>b.id===r.id)));
 assert.equal(c.filter(all,{...defaultAccessState,scene:'breakBack',result:'unknown'}).length,1);
 assert.ok(c.related['trace-failback-01'].some(e=>e.action==='failbackCompleted'));
});

test('audit scene changes reset filters and page, preserve page size, and support keyboard tabs',()=>{
 const {element}=uiSetup(true);element('auditReset').onclick();element('auditNext').onclick();assert.equal(element('auditPageNumber').textContent,'2 / 2');
 element('auditToken').value='2';element('auditToken').onchange();element('auditSearch').value='2001:db8';element('auditSearch').oninput();
 element('auditSceneBreakBack').onclick();assert.equal(element('auditSearch').value,'');assert.equal(element('auditToken').value,'all');assert.equal(element('auditCount').textContent,'共 4 条访问记录');assert.equal(element('auditPageNumber').textContent,'1 / 1');assert.equal(element('auditPage').classList.contains('break-back'),true);assert.equal(element('auditSceneBreakBack').attributes['aria-selected'],'true');
 element('auditSceneBreakBack').onkeydown({key:'ArrowLeft',preventDefault(){}});assert.equal(element('auditCount').textContent,'共 12 条访问记录');assert.equal(element('auditPage').classList.contains('break-back'),false);
 element('auditPageSize').value='20';element('auditPageSize').onchange();assert.equal(element('auditPageNumber').textContent,'1 / 1');element('auditSceneBreakBack').onclick();element('auditSceneDr').onclick();assert.equal(element('auditPageSize').value,'20');
 element('auditPageSize').value='10';element('auditPageSize').onchange();element('auditJump').value='2';element('auditJump').onchange();assert.equal(element('auditPageNumber').textContent,'2 / 2');element('auditJump').value='99';element('auditJump').onchange();assert.equal(element('auditPageNumber').textContent,'2 / 2');
});

test('reference layout includes scene tabs outside the card, token selection and full pagers',()=>{
 assert.match(html,/<div class="audit-scene-tabs" role="tablist"/);assert.match(html,/data-scene="breakBack"/);assert.match(html,/--bp:#922b62/);
 for(const id of ['tokenMore','tokenSearchType','tokenSearch','tokenRefresh','tokenSelectAll','tokenSelected','tokenPageSize','tokenJump','auditJump'])assert.ok(html.includes(`id="${id}"`),id);
 assert.match(html,/id="token-summary"|class="token-summary" hidden/);
 const c=vm.createContext({window:{}});vm.runInContext(readFileSync(path.join(dir,'translations.js'),'utf8'),c);assert.deepEqual(Object.keys(c.window.AGENT_MESSAGES.zh.list).sort(),Object.keys(c.window.AGENT_MESSAGES.en.list).sort());assert.equal(c.window.AGENT_MESSAGES.en.access.scenes.breakBack,'Failback');
});


test('audit details match the operation log drawer structure and retain audit facts',()=>{
 assert.match(html,/\.audit-detail-modal\{width:60%;height:calc\(100vh - 56px\)/);
 assert.match(html,/\.audit-drawer-mask\{padding:56px 0 0/);
 assert.match(html,/id="auditOverviewTab"[^>]*role="tab"/);
 assert.match(html,/\.audit-detail-fields\{display:grid;grid-template-columns:repeat\(2,minmax\(0,1fr\)\)/);
 assert.match(html,/\.audit-detail-field dd\{[^}]*margin:4px 0 0/);
 const drawer=html.slice(html.indexOf('<div id="auditDetail"'),html.indexOf('<div id="confirm"'));
 assert.doesNotMatch(drawer,/<footer/);assert.doesNotMatch(html,/class="related-events"|class="event-top"/);
 const {click,element}=uiSetup(true);click('[data-audit-detail]','access-02');
 assert.match(element('auditDetailCopy').innerHTML,/audit-info-section/);assert.match(element('auditDetailCopy').innerHTML,/接口密钥信息/);assert.match(element('auditDetailCopy').innerHTML,/恢复任务执行失败/);assert.match(element('auditDetailCopy').innerHTML,/状态码与访问结果/);
 click('[data-close]','auditDetail');click('[data-audit-detail]','access-06');assert.match(element('auditDetailCopy').innerHTML,/detail-value-status unknown/);assert.doesNotMatch(element('auditDetailCopy').innerHTML,/sl_agent_|undefined/);
});

test('creation and explanatory copy consistently call the credential an access token',()=>{
 const messages=readFileSync(path.join(dir,'translations.js'),'utf8');assert.doesNotMatch(html+messages,/CLI Access Token/);
 const c=vm.createContext({window:{}});vm.runInContext(messages,c);const {zh,en}=c.window.AGENT_MESSAGES;
 for(const key of ['create','createToken','createTitle','newPrompt']){assert.equal(zh[key],'创建接口密钥');assert.equal(en[key],'Create ApiKey');}
 assert.equal(zh.access.overview,'概览');assert.equal(en.access.overview,'Dashboard');
 assert.deepEqual(Object.keys(zh.access).sort(),Object.keys(en.access).sort());
});


test('integration uses the requested title, newmuse form labels and a default eligible token in the searchable combobox',()=>{
 const c=vm.createContext({window:{}});vm.runInContext(readFileSync(path.join(dir,'translations.js'),'utf8'),c);
 assert.equal(c.window.AGENT_MESSAGES.zh.promptTitle,'生成智能体安装提示词');assert.equal(c.window.AGENT_MESSAGES.en.promptSelect,'Please Select');
 assert.doesNotMatch(html,/生成 Agent 安装提示词|<select id="promptToken"/);
 assert.match(html,/id="promptToken"[^>]*role="combobox"[^>]*aria-autocomplete="list"/);
 assert.match(html,/#promptTokenLabel,\.prompt-result-label\{[^}]*font-weight:400;color:#595959/);
 const {element}=uiSetup(true);element('promptToken').onfocus();assert.equal(element('promptToken').value,'');assert.match(element('promptToken').placeholder,/production-cli/);assert.equal(element('generatePrompt').disabled,false);assert.match(element('promptTokenOptions').innerHTML,/production-cli|staging-agent/);assert.doesNotMatch(element('promptTokenOptions').innerHTML,/old-macbook|temporary-test/);
});

test('token search matches name, ID and masked prefix without indexing secrets or unavailable tokens',()=>{
 const {store,context}=modelSetup();assert.equal(context.filterPromptTokens(store.records,'STAGING',referenceNow)[0].id,2);assert.equal(context.filterPromptTokens(store.records,'8vJq',referenceNow)[0].id,2);assert.equal(context.filterPromptTokens(store.records,'2',referenceNow)[0].id,2);
 assert.equal(context.filterPromptTokens(store.records,'old-macbook',referenceNow).length,0);assert.equal(context.filterPromptTokens(store.records,'n8Hp',referenceNow).length,0);assert.equal(context.filterPromptTokens(store.records,'WspW6A0aXish',referenceNow).length,0);
});

test('choosing a token is explicit and searching retains the committed selection until replaced or cleared',()=>{
 const {element}=uiSetup(true);const input=element('promptToken'),key=(value)=>input.onkeydown({key:value,preventDefault(){}});
 input.onfocus();input.value='stag';input.oninput();assert.match(element('promptTokenOptions').innerHTML,/staging-agent/);assert.doesNotMatch(element('promptTokenOptions').innerHTML,/production-cli/);key('Enter');
 assert.match(input.value,/staging-agent/);assert.equal(element('generatePrompt').disabled,false);assert.doesNotMatch(element('promptOutput').innerHTML,/npx hyperbdr/);
 element('generatePrompt').onclick();assert.match(element('promptOutput').innerHTML,/npx hyperbdr-agent-kit install/);
 const generated=element('promptOutput').innerHTML;input.onfocus();assert.equal(element('generatePrompt').disabled,false);input.value='not-found';input.oninput();assert.equal(element('generatePrompt').disabled,false);assert.equal(element('promptOutput').innerHTML,generated);assert.equal(element('promptTokenNoMatch').textContent,'无匹配数据');assert.equal(element('promptTokenNoMatch').hidden,false);key('Escape');assert.match(input.value,/staging-agent/);
 input.onfocus();key('ArrowDown');key('Enter');assert.match(input.value,/production-cli/);element('promptTokenClear').onclick();assert.equal(input.value,'');assert.equal(element('generatePrompt').disabled,true);
});

test('invalidated selections return to empty instead of silently selecting the next token',()=>{
 const {element,click}=uiSetup(true);element('promptToken').onfocus();click('[data-prompt-token]',1);element('generatePrompt').onclick();click('[data-toggle]',1);element('confirmOk').onclick();assert.equal(element('promptToken').value,'');assert.equal(element('generatePrompt').disabled,true);assert.doesNotMatch(element('promptOutput').innerHTML,/npx hyperbdr/);
 click('[data-toggle]',2);element('confirmOk').onclick();element('promptToken').onfocus();assert.equal(element('promptTokenNoMatch').textContent,'暂无已启用接口密钥');assert.equal(element('promptTokenOptions').innerHTML,'');
});

test('agent-flow creation selects the new token but does not auto-generate and canceled intent is cleared',()=>{
 const {element,click}=uiSetup(true);element('newPromptToken').onclick();element('name').value='New Agent';element('submit').onclick();element('confirmOk').onclick();assert.match(element('promptToken').value,/New Agent/);assert.equal(element('generatePrompt').disabled,false);assert.doesNotMatch(element('promptOutput').innerHTML,/npx hyperbdr/);click('[data-close]','created');
 const other=uiSetup(true);other.element('newPromptToken').onclick();other.click('[data-close]','create');other.element('new').onclick();other.element('name').value='Manager Token';other.element('submit').onclick();other.element('confirmOk').onclick();assert.match(other.element('promptToken').value,/production-cli/);assert.equal(other.element('generatePrompt').disabled,false);assert.doesNotMatch(other.element('promptToken').value,/Manager Token/);
});


test('reopening, searching and reselecting never disable a valid committed token or discard its prompt',()=>{
 const {element,click,copyPrompt}=uiSetup(true),input=element('promptToken');input.onfocus();click('[data-prompt-token]',1);element('generatePrompt').onclick();const original=element('promptOutput').innerHTML;
 input.onfocus();assert.equal(element('generatePrompt').disabled,false);assert.equal(element('promptOutput').innerHTML,original);
 input.value='stag';input.oninput();assert.equal(element('generatePrompt').disabled,false);assert.equal(element('promptOutput').innerHTML,original);
 // Generating while a different token is only being searched still uses the committed token.
 element('generatePrompt').onclick();assert.match(element('promptOutput').innerHTML,/--api-key sl_agent_xrJl\.\.\./);assert.doesNotMatch(element('promptOutput').innerHTML,/--api-key sl_agent_8vJq/);assert.match(copyPrompt(),/--api-key sl_agent_xrJlWsp/);
 input.onkeydown({key:'Escape',preventDefault(){}});assert.match(input.value,/production-cli/);click('[data-prompt-token]',1);assert.equal(element('promptOutput').innerHTML,original);assert.equal(element('generatePrompt').disabled,false);
 // Committing a different valid option changes the token, but not button availability.
 input.onfocus();input.value='stag';input.oninput();click('[data-prompt-token]',2);assert.equal(element('generatePrompt').disabled,false);assert.doesNotMatch(element('promptOutput').innerHTML,/npx hyperbdr/);element('generatePrompt').onclick();assert.match(element('promptOutput').innerHTML,/--api-key sl_agent_8vJq\.\.\./);assert.match(copyPrompt(),/--api-key sl_agent_8vJqQ4d/);
 element('promptTokenClear').onclick();assert.equal(element('generatePrompt').disabled,true);assert.doesNotMatch(element('promptOutput').innerHTML,/npx hyperbdr/);
});


test('never-expiring tokens have a null expiry and retain enable, disable and delete behavior',()=>{
 const {store,context}=modelSetup();const raw='sl_agent_'+'x'.repeat(40);
 const token=store.create({n:'Never expires',d:'',days:'never'},raw,referenceNow);
 assert.equal(token.e,null);assert.equal(context.state(token,Date.parse('2099-01-01')), 'active');
 assert.equal(store.toggle(token.id,referenceNow),true);assert.equal(context.state(token,referenceNow),'disabled');assert.equal(token.e,null);
 assert.equal(store.toggle(token.id,referenceNow),true);assert.equal(context.state(token,referenceNow),'active');
 assert.equal(store.disable([token.id],referenceNow),1);assert.equal(token.e,null);
 assert.equal(store.delete(token.id),true);assert.equal(store.find(token.id),undefined);
 assert.ok(!JSON.stringify(store.records).includes(raw));
});

test('expiry selector defaults to Never Expires and both creation entry points reset it',()=>{
 assert.match(html,/<option value="never" selected>永不过期<\/option>/);
 for(const days of [7,30,90,180,365])assert.ok(html.includes('value="'+days+'"'));
 const {element,click}=uiSetup(true);
 element('new').onclick();assert.equal(element('days').value,'never');element('days').value='90';click('[data-close]','create');
 element('newPromptToken').onclick();assert.equal(element('days').value,'never');element('days').value='7';click('[data-close]','create');
 element('new').onclick();assert.equal(element('days').value,'never');
});

test('never-expiring creation is confirmed, cancellable and rendered without fabricated dates',()=>{
 const {element,click}=uiSetup(true);element('new').onclick();element('name').value='Long lived';element('submit').onclick();
 assert.match(element('confirmCopy').innerHTML,/永不过期/);assert.match(element('confirmCopy').innerHTML,/无到期时间/);
 assert.doesNotMatch(element('confirmCopy').innerHTML,/GMT\+08|Invalid|NaN|到期后/);
 click('[data-close]','confirm');assert.equal(element('days').value,'never');assert.equal(element('create').hidden,false);
 element('submit').onclick();element('confirmOk').onclick();assert.equal(element('created').hidden,false);assert.equal(element('outExp').value,'永不过期');
 assert.match(element('rows').innerHTML,/Long lived/);assert.match(element('rows').innerHTML,/>永不过期<\/td>/);assert.doesNotMatch(element('rows').innerHTML,/>null</);
});

test('English Never Expires and finite expiry creation retain their distinct policy and output',()=>{
 const {element,context}=uiSetup(true);context.window.AgentI18n.language='en';element('new').onclick();element('name').value='English token';element('submit').onclick();
 assert.match(element('confirmCopy').innerHTML,/Never Expires/);assert.match(element('confirmCopy').innerHTML,/no expiration date/);assert.doesNotMatch(element('confirmCopy').innerHTML,/GMT\+08|NaN/);
 element('confirmOk').onclick();assert.equal(element('outExp').value,'Never Expires');assert.match(element('rows').innerHTML,/Never Expires/);
 const finite=uiSetup(true);finite.element('new').onclick();finite.element('days').value='7';finite.element('name').value='Finite';finite.element('submit').onclick();assert.match(finite.element('confirmCopy').innerHTML,/7 天/);assert.match(finite.element('confirmCopy').innerHTML,/2026-11-24 12:00:00 GMT\+08:00/);finite.element('confirmOk').onclick();assert.equal(finite.element('outExp').value,'2026-11-24 12:00:00 GMT+08:00');
});

test('startup selects the first eligible token in list order and prepares its localized prompt without a generation event',()=>{
 const first=uiSetup(true);assert.match(first.element('promptToken').value,/production-cli/);assert.equal(first.element('generatePrompt').disabled,false);assert.match(first.element('promptOutput').innerHTML,/npx hyperbdr-agent-kit install/);assert.match(first.copyPrompt(),/--api-key sl_agent_xrJlWsp/);
 assert.doesNotMatch(first.element('auditRows').innerHTML,/生成了 HyperBDR/);
 const reordered=uiSetup(true,'store.records.reverse();');assert.match(reordered.element('promptToken').value,/staging-agent/);assert.match(reordered.copyPrompt(),/--api-key sl_agent_8vJq/);
 const skip=uiSetup(true,"store.records[0].s='disabled';");assert.match(skip.element('promptToken').value,/staging-agent/);
});

test('startup without eligible tokens stays empty and explicit clear never reselects a token',()=>{
 for(const seed of ['store.records=[];',"store.records.forEach(t=>t.s='disabled');"]){const {element}=uiSetup(true,seed);assert.equal(element('promptToken').value,'');assert.equal(element('generatePrompt').disabled,true);assert.doesNotMatch(element('promptOutput').innerHTML,/npx hyperbdr/);}
 const {element}=uiSetup(true);element('promptTokenClear').onclick();element('tokenRefresh').onclick();assert.equal(element('promptToken').value,'');assert.equal(element('generatePrompt').disabled,true);assert.doesNotMatch(element('promptOutput').innerHTML,/npx hyperbdr/);
});



function usageSetup(){
 const dictionary=vm.createContext({window:{}});vm.runInContext(readFileSync(path.join(dir,'translations.js'),'utf8'),dictionary);
 const nodes=new Map(),element=id=>{if(!nodes.has(id))nodes.set(id,{id,textContent:'',innerHTML:'',dataset:{},attributes:{},setAttribute(k,v){this.attributes[k]=String(v);}});return nodes.get(id);};
 let focused='';const tabs=['setup','license','workflow','operations'].map(id=>({dataset:{usageCat:id},focus(){focused=id;}}));
 const c=vm.createContext({window:{AgentI18n:{language:'zh'}},$:element,document:{querySelector:s=>tabs.find(t=>s==='[data-usage-cat="'+t.dataset.usageCat+'"]'),querySelectorAll:()=>tabs},L:()=>dictionary.window.AGENT_MESSAGES[c.window.AgentI18n.language],text:(node,value)=>{node.textContent=value;},esc:v=>String(v??'').replace(/[&<>"']/g,ch=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch])),setTimeout(){return 1;},clearTimeout(){}});
 const logic=script.slice(script.indexOf('const COPY_ICON_SVG'),script.indexOf('function buildAgentPrompt'));
 vm.runInContext(script.match(/const AGENT_SERVICE_URL='[^']+';/)[0]+logic+';renderAgentUsage();',c);
 return{element,context:c,dictionary,focused:()=>focused};
}

test('reference usage layout stays below installation prompt and contains quick start, scenario cards and footer',()=>{
 const start=html.indexOf('<section class="card agent-usage"'),end=html.indexOf('</section>',start);const section=html.slice(start,end);
 assert.ok(start>html.indexOf('id="promptNote"'));assert.ok(end<html.indexOf('<div id="tokenPage"'));
 for(const id of ['agentUsageTitle','agentUsageIntro','agentUsageHowTitle','agentUsageHowSteps','agentUsageCategoryTabs','agentUsageScenariosGrid','agentUsageReminder','agentUsageDomain','usageCopyDomain'])assert.ok(section.includes('id="'+id+'"'),id);
 assert.match(section,/role="tablist"/);assert.match(section,/role="tabpanel"/);
 assert.match(html,/\.agent-usage-how-steps\{[^}]*grid-template-columns:repeat\(3,minmax\(0,1fr\)\)/);
 assert.match(html,/\.agent-usage-scenarios-grid\{[^}]*grid-template-columns:minmax\(0,1fr\)/);
 assert.match(html,/@media\(max-width:1024px\)/);
 assert.doesNotMatch(section,/agent-usage-flow|agent-usage-order|<blockquote/);
 assert.doesNotMatch(script,/class="agent-usage-scenario-num"/);
});

test('reference usage copy has matching bilingual contracts and all expected scenario prompts',()=>{
 const {dictionary}=usageSetup(),{zh,en}=dictionary.window.AGENT_MESSAGES;
 assert.deepEqual(Object.keys(zh.usage).sort(),Object.keys(en.usage).sort());assert.deepEqual(Object.keys(zh.usageUi).sort(),Object.keys(en.usageUi).sort());
 for(const m of [zh,en]){assert.equal(m.usage.steps.length,3);assert.equal(m.usage.scenarios.length,4);for(const s of m.usage.scenarios){assert.equal(s.prompts.length,3);assert.deepEqual(Object.keys(s).sort(),['id','outcome','prompts','subtitle','title']);}}
 const prompts=Array.from(zh.usage.scenarios).flatMap(s=>Array.from(s.prompts));
 for(const p of ['我如何安装智能体','我如何添加授权','我要将 VMware 虚拟机容灾到华为云，请引导我完成流程'])assert.ok(prompts.includes(p));
 assert.match(zh.usage.reminder,/影响.*确认执行/);assert.match(zh.usage.networkBefore,/智能体运行环境.*HTTPS/);
});

test('usage rendering defaults to Install and Connect with four tabs and one full-width card',()=>{
 const {element}=usageSetup();assert.equal(element('agentUsageTitle').textContent,'您可以这样使用智能体');
 assert.equal((element('agentUsageHowSteps').innerHTML.match(/class="agent-usage-how-step"/g)||[]).length,3);
 assert.equal((element('agentUsageScenariosGrid').innerHTML.match(/class="agent-usage-scenario"/g)||[]).length,1);
 assert.equal((element('agentUsageScenariosGrid').innerHTML.match(/data-usage-copy-prompt=/g)||[]).length,3);
 assert.equal(element('agentUsageDomain').textContent,'hyperbdr.com');
 assert.equal(element('usageCopyDomain').attributes['aria-label'],'复制服务地址');

});

test('language switch preserves active scenario and escapes translated titles, prompt text and attributes',()=>{
 const {element,context,dictionary}=usageSetup();context.window.AgentI18n.language='en';vm.runInContext('renderAgentUsage()',context);
 assert.equal(element('agentUsageTitle').textContent,dictionary.window.AGENT_MESSAGES.en.usage.title);assert.match(element('agentUsageScenariosGrid').innerHTML,/data-scenario-id="setup"/);assert.equal((element('agentUsageScenariosGrid').innerHTML.match(/class="agent-usage-scenario"/g)||[]).length,1);
 dictionary.window.AGENT_MESSAGES.en.usage.scenarios[0].title='<img src=x onerror=alert(1)>';
 dictionary.window.AGENT_MESSAGES.en.usage.scenarios[0].prompts[0]='<img src=x>" autofocus onfocus="alert(1)';vm.runInContext('renderAgentUsage()',context);
 assert.doesNotMatch(element('agentUsageScenariosGrid').innerHTML,/<img|aria-label="[^"]*" autofocus/);assert.match(element('agentUsageScenariosGrid').innerHTML,/&lt;img/);assert.match(element('agentUsageScenariosGrid').innerHTML,/&quot;/);
});

test('copying a usage example copies only that prompt and reports success after clipboard completion',async()=>{
 const ui=uiSetup(true),writes=[];let resolveWrite;
 ui.context.navigator.clipboard.writeText=value=>{writes.push(value);return new Promise(resolve=>{resolveWrite=resolve;});};
 const label={textContent:'复制'},classes=new Set(),button={dataset:{usageCopyPrompt:'workflow:0'},querySelector:()=>label,classList:{add:s=>classes.add(s),remove:s=>classes.delete(s)}};
 ui.dispatchClick({closest:s=>s==='[data-usage-copy-prompt]'?button:null});assert.equal(label.textContent,'复制');assert.equal(classes.size,0);
 assert.equal(writes[0],'我要将 VMware 虚拟机容灾到华为云，请引导我完成流程');assert.doesNotMatch(writes[0],/sl_agent_|--api-key/);
 resolveWrite();await new Promise(resolve=>setImmediate(resolve));assert.equal(label.textContent,'已复制');assert.equal(classes.has('is-copied'),true);assert.equal(ui.element('toast').dataset.type,'success');
});

test('usage clipboard failures never show copied state; domain copy uses the installation service URL',async()=>{
 const ui=uiSetup(true);ui.context.navigator.clipboard.writeText=async()=>{throw Error('denied');};
 const label={textContent:'复制'},classes=new Set(),button={dataset:{usageCopyPrompt:'setup:0'},querySelector:()=>label,classList:{add:s=>classes.add(s),remove:s=>classes.delete(s)}};
 ui.dispatchClick({closest:s=>s==='[data-usage-copy-prompt]'?button:null});await new Promise(resolve=>setImmediate(resolve));assert.equal(label.textContent,'复制');assert.equal(classes.size,0);assert.equal(ui.element('toast').dataset.type,'error');
 let value;ui.context.navigator.clipboard.writeText=async text=>{value=text;};const domain={classList:{add(){},remove(){}}};ui.dispatchClick({closest:s=>s==='#usageCopyDomain'?domain:null});await new Promise(resolve=>setImmediate(resolve));assert.equal(value,'https://hyperbdr.com');
});



test('agent page retains fluid width and only the four requested scenario tabs',()=>{
 for(const selector of ['.prompt-controls','.prompt-output','.prompt-note','.agent-usage-content']){
  const declaration=html.slice(html.indexOf(selector+'{')).split('}')[0];assert.doesNotMatch(declaration,/max-width:\d+px/);
 }
 assert.match(html,/\.agent-usage-content\{width:100%;min-width:0\}/);
 const {element,context,focused}=usageSetup();
 assert.equal((element('agentUsageCategoryTabs').innerHTML.match(/role="tab"/g)||[]).length,4);
 assert.doesNotMatch(element('agentUsageCategoryTabs').innerHTML,/全部场景|usageCatTab-all|data-usage-cat="all"/);
 for(const category of ['setup','license','workflow','operations']){
  vm.runInContext("selectUsageCategory('"+category+"',true)",context);
  assert.equal(focused(),category);assert.match(element('agentUsageScenariosGrid').innerHTML,new RegExp('data-scenario-id="'+category+'"'));
  assert.equal((element('agentUsageScenariosGrid').innerHTML.match(/data-scenario-id=/g)||[]).length,1);
  assert.equal((element('agentUsageScenariosGrid').innerHTML.match(/data-usage-copy-prompt=/g)||[]).length,3);
  assert.equal(element('agentUsageScenariosGrid').attributes['aria-labelledby'],'usageCatTab-'+category);
 }
 context.window.AgentI18n.language='en';vm.runInContext('renderAgentUsage()',context);
 assert.match(element('agentUsageScenariosGrid').innerHTML,/data-scenario-id="operations"/);
 vm.runInContext("selectUsageCategory('all')",context);assert.match(element('agentUsageScenariosGrid').innerHTML,/data-scenario-id="setup"/);
});

test('four-tab keyboard navigation cycles without an All category',()=>{
 const ui=uiSetup(true),ids=['setup','license','workflow','operations'];const tabs=ids.map(id=>({dataset:{usageCat:id},focus(){}}));
 ui.context.document.querySelectorAll=()=>tabs;ui.context.document.querySelector=s=>tabs.find(t=>s==='[data-usage-cat="'+t.dataset.usageCat+'"]');
 for(const [from,key,to] of [['setup','ArrowLeft','operations'],['operations','ArrowRight','setup'],['setup','End','operations'],['operations','Home','setup'],['setup','ArrowDown','license'],['license','ArrowUp','setup']]){
  ui.key({key,target:{closest:s=>s==='[data-usage-cat]'?tabs[ids.indexOf(from)]:null}});
  assert.match(ui.element('agentUsageCategoryTabs').innerHTML,new RegExp('id="usageCatTab-'+to+'"[^>]*aria-selected="true"'));
 }
});


test('scenario tabs sit below the direct-question heading and stay left aligned on desktop',()=>{
 assert.match(html,/\.agent-usage-scenarios-head\{display:flex;flex-direction:column;align-items:flex-start;gap:16px;margin-bottom:16px\}/);
 const start=html.indexOf('<div class="agent-usage-scenarios-head">');const end=html.indexOf('<div class="agent-usage-scenarios-grid"',start);const head=html.slice(start,end);
 assert.ok(head.indexOf('id="agentUsageScenariosTitle"')<head.indexOf('id="agentUsageCategoryTabs"'));
});


test('usage reminder and connection requirement stack vertically at every screen width',()=>{
 assert.match(html,/\.agent-usage-footer\{display:grid;grid-template-columns:minmax\(0,1fr\);gap:16px/);
 const start=html.indexOf('<div class="agent-usage-footer">');const end=html.indexOf('</section>',start);const footer=html.slice(start,end);
 assert.ok(footer.indexOf('id="agentUsageReminder"')<footer.indexOf('id="agentUsageNetworkTitle"'));
});


test('agent page adopts newmuse neutral palette, 14px body and 12px assistance without reference-only blue shades',()=>{
 const styles=html.slice(html.indexOf('/* newmuse visual alignment:'),html.indexOf('/* Lists:'));
 assert.match(styles,/#agentPage\{--agent-surface:#f5f5f5;--agent-surface-light:#fafafa;--agent-divider:#e3e3e3;--agent-border:#d9d9d9;--agent-title:#262626;--agent-body:#595959/);
 assert.match(styles,/\.agent-usage-prompt-text\{[^}]*font:400 14px\/22px var\(--font\);color:var\(--agent-body\)/);
 assert.match(styles,/\.agent-usage-header p\{[^}]*font:12px\/20px var\(--font\)/);
 assert.match(styles,/\.agent-usage-scenario-head\{padding:16px;background:var\(--agent-surface\)/);
 assert.doesNotMatch(styles,/#e2e8f0|#f7f9fc|#e6ebf1|#3d444d|#4a6b8c|#f0f6fc|#fdfaf4/);
});

test('usage scene controls use newmuse underline tabs and standard compact buttons',()=>{
 const styles=html.slice(html.indexOf('/* newmuse visual alignment:'),html.indexOf('/* Lists:'));
 assert.match(styles,/\.agent-usage-category-tabs\{[^}]*width:100%;[^}]*border-bottom:1px solid var\(--agent-divider\)/);
 assert.match(styles,/\.usage-cat-btn\{height:38px;padding:7px 16px;[^}]*border-bottom:2px solid transparent;[^}]*font:400 14px\/22px var\(--font\)/);
 assert.match(styles,/\.usage-cat-btn\[aria-selected="true"\]\{[^}]*border-bottom-color:var\(--p\);font-weight:400;box-shadow:none/);
 assert.match(styles,/\.usage-copy-prompt-btn\{[^}]*height:32px;padding:0 12px;[^}]*border:1px solid var\(--agent-border\);border-radius:2px/);
 assert.match(styles,/\.agent-usage-callout\{[^}]*padding:8px 16px;border-radius:4px/);
 assert.match(styles,/\.agent-usage-callout-reminder\{background:var\(--agent-warning-bg\);border:1px solid var\(--warn\)/);
});


test('direct question heading has no changing scenario or prompt-count summary',()=>{
 assert.doesNotMatch(html,/agentUsageScenariosMeta|agent-usage-section-meta|summarySingle|totalPrompts/);
 const start=html.indexOf('<div class="agent-usage-scenarios-title-group">');const end=html.indexOf('</div>',start);
 const heading=html.slice(start,end);assert.match(heading,/id="agentUsageScenariosTitle"/);assert.equal((heading.match(/<h3/g)||[]).length,1);assert.doesNotMatch(heading,/<span/);
 const {element,context}=usageSetup();for(const id of ['setup','license','workflow','operations']){vm.runInContext("selectUsageCategory('"+id+"')",context);assert.match(element('agentUsageScenariosGrid').innerHTML,new RegExp('data-scenario-id="'+id+'"'));}
});


test('quick start restores reference 01, 02 and 03 badges in both languages without numbering scenario cards',()=>{
 const {element,context}=usageSetup();
 for(const language of ['zh','en']){
  context.window.AgentI18n.language=language;vm.runInContext('renderAgentUsage()',context);
  const steps=element('agentUsageHowSteps').innerHTML;
  assert.deepEqual(Array.from(steps.matchAll(/class="agent-usage-step-num" aria-hidden="true">(\d+)<\/span>/g),m=>m[1]),['01','02','03']);
  assert.equal((steps.match(/<h3>/g)||[]).length,3);
  assert.doesNotMatch(element('agentUsageScenariosGrid').innerHTML,/agent-usage-step-num|agent-usage-scenario-num/);
 }
 assert.match(html,/\.agent-usage-how-step-top\{display:flex;align-items:center;gap:8px/);
 assert.match(html,/\.agent-usage-step-num\{[^}]*min-width:22px;height:20px;[^}]*font-variant-numeric:tabular-nums/);
});


function localeSetup(saved,{readFails=false,writeFails=false}={}){
 const writes=[],context=vm.createContext({window:{renderAgentLanguage(){writes.push('render');}},localStorage:{getItem(){if(readFails)throw Error('blocked');return saved;},setItem(key,value){if(writeFails)throw Error('blocked');writes.push([key,value]);}}});
 vm.runInContext(readFileSync(path.join(dir,'translations.js'),'utf8'),context);vm.runInContext(readFileSync(path.join(dir,'i18n.js'),'utf8'),context);return{locale:context.window.AgentI18n,context,writes};
}

test('first visit defaults to English, including invalid or inaccessible saved preferences',()=>{
 for(const saved of [null,'','invalid']){const {locale}=localeSetup(saved);assert.equal(locale.language,'en');assert.equal(locale.t('promptTitle'),'Generate Agent Setup Prompt');}
 assert.equal(localeSetup(null,{readFails:true}).locale.language,'en');
 assert.match(html,/<html lang="en">/);assert.match(html,/<title>HyperBDR - Agent Integration<\/title>/);
});

test('saved language preferences and manual switching continue to work with an English default',()=>{
 for(const saved of ['zh','en'])assert.equal(localeSetup(saved).locale.language,saved);
 const {locale,writes,context}=localeSetup(null);locale.toggle();assert.equal(locale.language,'zh');assert.equal(locale.t('promptTitle'),'生成智能体安装提示词');locale.toggle();assert.equal(locale.language,'en');
 assert.deepEqual(writes.filter(v=>Array.isArray(v)),[['hyperbdr-agent-language','zh'],['hyperbdr-agent-language','en']]);
 locale.set('invalid');assert.equal(locale.language,'en');assert.equal(writes.filter(v=>v==='render').length,2);
 context.window.AGENT_MESSAGES.en.testFallback='English fallback';locale.set('zh');assert.equal(locale.t('testFallback'),'English fallback');
 const blocked=localeSetup(null,{writeFails:true});blocked.locale.set('zh');assert.equal(blocked.locale.language,'zh');
});

test('thumbnail is standalone, entirely English and shows the current ready-to-use default state',()=>{
 const svg=readFileSync(path.join(dir,'thumbnail.svg'),'utf8');
 assert.doesNotMatch(svg,/[\u3400-\u9fff]/);
 for(const label of ['Agent Integration','ApiKey','Audit Logs','Generate Agent Setup Prompt','production-cli','Installation Prompt','How to use your agent','Install &amp; Connect'])assert.ok(svg.includes(label),label);
 assert.match(svg,/>01<\/text>/);assert.match(svg,/>02<\/text>/);assert.match(svg,/>03<\/text>/);
 assert.match(svg,/first enabled ApiKey is selected/);assert.match(svg,/data:image\/png;base64,/);assert.doesNotMatch(svg,/(?:href|src)="(?:https?:|\/)/);
 assert.doesNotMatch(svg,/Please Select|disabled state/);
});


test('usage section titles are semantic h3 headings with 14px bold type and 22px line height',()=>{
 for(const id of ['agentUsageHowTitle','agentUsageScenariosTitle'])assert.match(html,new RegExp('<h3 id="'+id+'" class="agent-usage-section-label">[^<]+</h3>'));
 assert.match(html,/\.agent-usage-section-label\{margin:0;font:700 14px\/22px var\(--font\);color:var\(--agent-title\)\}/);
});


test('usage headings use the requested 16px H2 and 14px H3 hierarchy',()=>{
 assert.match(html,/\.agent-usage h2\{margin:0 0 8px;font:700 16px\/24px var\(--font\)/);
 assert.match(html,/\.agent-usage-section-label\{margin:0;font:700 14px\/22px var\(--font\)/);
});


test('installation prompt masks the key on screen but copies the complete key in Chinese and English',async()=>{
 const ui=uiSetup(true),raw='sl_agent_xrJlWspW6A0aXishXP0OkCXUsJqogPdBFUd6JULEi1U';
 for(const lang of ['zh','en']){
  ui.context.window.AgentI18n.language=lang;ui.element('generatePrompt').onclick();
  const output=ui.element('promptOutput').innerHTML;assert.match(output,/--api-key sl_agent_xrJl\.\.\./);assert.doesNotMatch(output,new RegExp(raw));assert.doesNotMatch(output,/data-prompt=/);
  const copied=ui.copyPrompt();assert.ok(copied.includes('--api-key '+raw));assert.doesNotMatch(copied,/sl_agent_xrJl\.\.\./);
  assert.match(copied,lang==='en'?/Install and configure/:/请在本机安装并配置/);
 }
 assert.doesNotMatch(script,/dataset\.prompt(?:\W|$)/);
});

test('clearing, disabling and deleting the selected key invalidate the private copy payload',()=>{
 for(const action of ['clear','disable','delete']){
  const ui=uiSetup(true);assert.match(ui.copyPrompt(),/--api-key sl_agent_xrJlWsp/);
  const writes=[];ui.context.navigator.clipboard.writeText=async value=>{writes.push(value);};
  if(action==='clear')ui.element('promptTokenClear').onclick();else{ui.click(action==='disable'?'[data-toggle]':'[data-delete]',1);ui.element('confirmOk').onclick();}
  ui.copyPrompt();assert.equal(writes.length,0);assert.doesNotMatch(ui.element('promptOutput').innerHTML,/--api-key/);
 }
});

test('newly generated keys use a masked display and a full-value clipboard payload',()=>{
 const ui=uiSetup(true);ui.element('newPromptToken').onclick();ui.element('name').value='New ApiKey';ui.element('submit').onclick();ui.element('confirmOk').onclick();
 const raw=ui.element('outToken').textContent;ui.click('[data-close]','created');ui.element('generatePrompt').onclick();
 assert.match(ui.element('promptOutput').innerHTML,/--api-key sl_agent_0d0d\.\.\./);assert.ok(!ui.element('promptOutput').innerHTML.includes(raw));assert.ok(ui.copyPrompt().includes('--api-key '+raw));
});

test('masked-only records do not silently copy an unusable truncated key',()=>{
 const ui=uiSetup(true,"store.records[0].raw='';");assert.match(ui.element('promptOutput').innerHTML,/sl_agent_xrJl\.\.\./);assert.match(ui.element('promptOutput').innerHTML,/id="copyPrompt"[^>]*disabled/);
 const writes=[];ui.context.navigator.clipboard.writeText=async value=>writes.push(value);ui.copyPrompt();assert.equal(writes.length,0);
});

test('management navigation uses ApiKey in English and the requested Chinese name without changing routes',()=>{
 const c=vm.createContext({window:{}});vm.runInContext(readFileSync(path.join(dir,'translations.js'),'utf8'),c);
 for(const [lang,name] of [['zh','接口密钥'],['en','ApiKey']]){const m=c.window.AGENT_MESSAGES[lang];assert.equal(m.tokenPage,name);assert.equal(m.tokenManagement,name);assert.equal(m.navSide[5],name);}
 assert.match(html,/id="navTokens"[^>]*href="#token-management">接口密钥<\/a>/);
 assert.doesNotMatch(html+readFileSync(path.join(dir,'translations.js'),'utf8')+readFileSync(path.join(dir,'thumbnail.svg'),'utf8'),/接口密钥管理|Token Management/);
});


test('clipboard fallback copies the full installation prompt and removes its temporary field',async()=>{
 const ui=uiSetup(true);ui.context.navigator.clipboard.writeText=async()=>{throw Error('not available');};
 let selected=false,removed=false,appended=false,commandValue;const field={value:'',style:{},setAttribute(){},select(){selected=true;},remove(){removed=true;}};
 ui.context.document.createElement=tag=>{assert.equal(tag,'textarea');return field;};ui.context.document.body.appendChild=()=>{appended=true;};ui.context.document.execCommand=command=>{assert.equal(command,'copy');commandValue=field.value;return true;};
 ui.dispatchClick({closest:s=>s==='#copyPrompt'?ui.element('copyPrompt'):null});await new Promise(resolve=>setImmediate(resolve));
 assert.equal(selected,true);assert.equal(appended,true);assert.equal(removed,true);assert.match(commandValue,/--api-key sl_agent_xrJlWspW6A0aXishXP0OkCXUsJqogPdBFUd6JULEi1U/);assert.equal(ui.element('toast').dataset.type,'success');
 assert.doesNotMatch(ui.element('promptOutput').innerHTML,/sl_agent_xrJlWsp/);
});

test('failed clipboard fallback still removes temporary secret text and reports an error',async()=>{
 const ui=uiSetup(true);ui.context.navigator.clipboard.writeText=async()=>{throw Error('denied');};let removed=false;
 const field={value:'',style:{},setAttribute(){},select(){},remove(){removed=true;}};ui.context.document.createElement=()=>field;ui.context.document.body.appendChild=()=>{};ui.context.document.execCommand=()=>false;
 ui.dispatchClick({closest:s=>s==='#copyPrompt'?ui.element('copyPrompt'):null});await new Promise(resolve=>setImmediate(resolve));assert.equal(removed,true);assert.equal(ui.element('toast').dataset.type,'error');
});


test('English credential terminology consistently uses ApiKey without changing internal field names',()=>{
 const c=vm.createContext({window:{}});vm.runInContext(readFileSync(path.join(dir,'translations.js'),'utf8'),c);
 const {en,zh}=c.window.AGENT_MESSAGES;
 assert.equal(en.createTitle,'Create ApiKey');assert.equal(en.tokenPage,'ApiKey');assert.equal(en.access.headers[1],'ApiKey');assert.equal(en.access.credential,'ApiKey Information');
 const values=value=>typeof value==='string'?[value]:value&&typeof value==='object'?Object.values(value).flatMap(values):[];
 for(const value of values(en)){assert.doesNotMatch(value,/\baccess token\b|\btoken\b|\btokens\b/i);assert.doesNotMatch(value,/\bAPIKey\b/);}
 assert.equal(zh.createTitle,'创建接口密钥');assert.equal(zh.tokenPage,'接口密钥');
 assert.match(html,/access_token_id/);assert.match(html,/#token-management/);assert.match(html,/service URL and ApiKey/);
 const svg=readFileSync(path.join(dir,'thumbnail.svg'),'utf8');assert.match(svg,/>\+ Create ApiKey<\/text>/);assert.doesNotMatch(svg,/Access Token|access token|APIKey/);
});


test('Chinese credential terminology consistently uses interface key throughout all three pages',()=>{
 const c=vm.createContext({window:{}});vm.runInContext(readFileSync(path.join(dir,'translations.js'),'utf8'),c);
 const zh=c.window.AGENT_MESSAGES.zh;
 assert.equal(zh.createTitle,'创建接口密钥');assert.equal(zh.name,'接口密钥名称');assert.equal(zh.promptToken,'接口密钥编号');assert.equal(zh.headers[1],'接口密钥');assert.equal(zh.access.credential,'接口密钥信息');assert.equal(zh.access.headers[1],'使用接口密钥');
 const values=value=>typeof value==='string'?[value]:value&&typeof value==='object'?Object.values(value).flatMap(values):[];
 for(const value of values(zh))assert.doesNotMatch(value,/令牌/);
 assert.doesNotMatch(html,/令牌/);assert.match(html,/传入服务地址与接口密钥/);assert.match(html,/不要把接口密钥提交到版本库/);
 assert.match(html,/access_token_id/);assert.match(html,/#token-management/);
 const ui=uiSetup(true);assert.match(ui.element('promptOutput').innerHTML,/接口密钥/);assert.match(ui.copyPrompt(),/接口密钥/);
});
