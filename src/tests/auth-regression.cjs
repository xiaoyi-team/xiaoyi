const fs = require('fs');
const vm = require('vm');
const ts = require('typescript');
const assert = require('node:assert/strict');
const path = require('node:path');
function load(file, context = {}) {
 let source = fs.readFileSync(path.join(__dirname, '..', file), 'utf8').replace(/import\.meta\.env\??\.VITE_API_BASE_URL/, '"https://api.test"');
 const code = ts.transpileModule(source, {
  compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
 }).outputText;
 const exports = {};
 const module = {exports};
 vm.runInNewContext(code, {exports, module, require:()=>({}), URL, Headers, Response, Event, Error, ...context});
 return module.exports;
}
const nav = load('auth/navigation.ts');
for (const bad of [null,'https://evil.test','//evil.test','/login','/login#x','/a/../login','/%00','/%0a','/%5cevil','/%2flogin','/%6cogin','/%zz']) assert.equal(nav.getSafeRedirect(bad), '/home', String(bad));
for (const good of ['/wish?year=2026#photos','/wish?q=100%25','/wish?q=%2Ffoo']) assert.equal(nav.getSafeRedirect(good), good);
const target = '/wish?q=%2Ffoo#photos';
assert.equal(nav.getSafeRedirect(new URLSearchParams(nav.buildLoginPath({pathname:'/wish', search:'?q=%2Ffoo',hash:'#photos'}).split('?')[1]).get('redirect')),target);
function storage() { const data = new Map(); return {getItem:k=>data.get(k)??null,setItem:(k,v)=>data.set(k,v),removeItem:k=>data.delete(k)}; }
(async()=>{
 let events = 0, reply;
 let lastRequest;
 const client = load('api/client.ts', {localStorage:storage(),sessionStorage:storage(),window:{location:{href:'https://site.test/'},dispatchEvent:()=>events++},
  fetch:async (url, options)=>{ lastRequest={url, options}; return typeof reply==='function' ? reply(options) : reply; }});
 client.setAuthToken('old'); reply = new Response('<html>unauthorized</html>', {status:401});
 let unauthorized = 0;
 await assert.rejects(client.apiRequest('/user/info',{responseType:'json',onUnauthorizedResponse:()=>{ assert.equal(client.getAccessToken(),'old'); unauthorized++; }}),e=>e.status===401);
 assert.equal(client.hasAuthToken(),false); assert.equal(events,1);
 client.setAuthToken('old'); reply=()=>{client.setAuthToken('new'); return new Response('bad',{status:401});};
 await assert.rejects(client.apiRequest('/user/info',{responseType:'json',onUnauthorizedResponse:()=>unauthorized++}));
 assert.equal(unauthorized,1);
 assert.equal(client.getAccessToken(),'new'); assert.equal(events,1);
 reply=new Response('{}',{status:403}); await assert.rejects(client.apiRequest('/private')); assert.equal(client.getAccessToken(),'new');
 reply=new Response('Internal Server Error',{status:500});
 await assert.rejects(client.apiRequest('/login',{auth:false,responseType:'json'}),e=>e.status===500 && e.message.includes('500') && !e.message.includes('格式'));
 reply = new Response(new Uint8Array([0, 255]));
 let prepared = false;
 const file = await client.apiRequest('/api/template', {
  baseUrl: '', responseType: 'blob', beforeFetch: () => { prepared = true; },
 });
 assert.equal(prepared, true);
 assert.deepEqual([...new Uint8Array(await file.arrayBuffer())], [0, 255]);
 assert.equal(lastRequest.url, '/api/template');

 reply = new Response(JSON.stringify({ detail: '业务错误' }), {
  status: 400, headers: { 'Content-Type': 'application/json', 'X-Biz-Code': 'AWARD_001' },
 });
 await assert.rejects(client.apiRequest('/api/template', { baseUrl: '', responseType: 'blob' }), error =>
  error instanceof client.ApiError && error.message === '业务错误' && error.bizCode === 'AWARD_001' &&
  error.data.detail === '业务错误' && error.phase === 'response-received' && error.responseStatus === 400,
 );

 reply = new Response(null, { status: 401 });
 await assert.rejects(client.apiRequest('/user/info', { isAuthSessionCurrent: () => false }));
 assert.equal(client.getAccessToken(), 'new');
 assert.equal(events, 1);

 const controller = new AbortController();
 controller.abort();
 reply = ({ signal }) => { signal.throwIfAborted(); };
 await assert.rejects(client.apiRequest('/user/info', { signal: controller.signal }), error =>
  error.name === 'AbortError' && error.phase === 'fetch-invoked',
 );
 assert.equal(lastRequest.options.signal, controller.signal);

 let userReply;
 let userRequest;
 const auth = load('api/auth.ts', {require:()=>({apiRequest:async(_url, options)=>{ userRequest=options; return userReply; }})});
 userReply={code:200,data:{user_id:13,uid:'test-admin',nickname:'admin',is_admin:true,birthday:null}};
 assert.equal((await auth.getCurrentUserApi(controller.signal)).is_admin,true);
 assert.equal(userRequest.signal, controller.signal);
 userReply={code:200,data:{uid:'test-user',is_admin:false,profile_finished:true}};
 assert.equal((await auth.getCurrentUserApi()).profile_finished,true);
 userReply={data:{is_admin:'true'}};
 await assert.rejects(auth.getCurrentUserApi());
 console.log('PASS: redirect validation, encoding roundtrip, 401 callback and isolation, 403 retention, Blob and business errors, request cancellation');
})().catch(e=>{console.error(e);process.exitCode=1;});

