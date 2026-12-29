import test from 'node:test';
import assert from 'node:assert/strict';
import { registerHooks } from 'node:module';
const resolver=registerHooks({resolve(specifier,context,next){try{return next(specifier,context);}catch(error){
 if(error.code==='ERR_MODULE_NOT_FOUND'&&specifier.startsWith('.')&&!/\.[a-z]+$/i.test(specifier))return next(specifier+'.ts',context);throw error;
}}});
const {saveProfileChanges}=await import('../src/auth/saveProfileChanges.ts');
const {createIdentitySession}=await import('../src/auth/identitySession.ts');
const authApi=await import('../src/api/auth.ts');
const authStorage=await import('../src/api/client.ts');
resolver.deregister();
const before={nickname:'原昵称',birthday:'01-31'};
const draft={nickname:'新昵称',birthday:'02-29'};
function fixture(profile={nickname:'原昵称',birthday:'2000-01-31',nickname_remain:5}){
 const calls=[];let current=true;
 const api={isCurrent:()=>current,readProfile:async()=>({...profile}),
  saveNickname:async value=>{calls.push(['nickname',value]);profile.nickname=value;profile.nickname_remain--;},
  saveBirthday:async value=>{calls.push(['birthday',value]);profile.birthday=value;}};
 return {api,calls,profile,changeIdentity:()=>{current=false;}};
}
test('saves nickname and birthday, then refresh/retry does not spend another rename',async()=>{
 const f=fixture(),checkpoint={};await saveProfileChanges(before,draft,checkpoint,f.api);
 await saveProfileChanges(before,draft,checkpoint,f.api);
 assert.deepEqual(f.calls,[['nickname','新昵称'],['birthday','2000-02-29']]);
 assert.equal(f.profile.nickname_remain,4);
});
test('latest zero quota blocks nickname but permits birthday-only changes',async()=>{
 const f=fixture({nickname:'原昵称',birthday:null,nickname_remain:0});
 await assert.rejects(()=>saveProfileChanges(before,draft,{},f.api),/次数已用尽/);
 assert.equal(f.calls.length,0);
 await saveProfileChanges(before,{...before,birthday:'02-29'},{},f.api);
 assert.deepEqual(f.calls,[['birthday','2000-02-29']]);
 assert.equal(f.profile.nickname_remain,0);
});
test('separate device checkpoints share the account quota returned by the server',async()=>{
 const f=fixture({nickname:'原昵称',birthday:'2000-01-31',nickname_remain:1});
 const deviceA={},deviceB={};
 await saveProfileChanges(before,{...before,nickname:'设备甲改名'},deviceA,f.api);
 assert.equal(f.profile.nickname_remain,0);
 await assert.rejects(()=>saveProfileChanges(before,{...before,nickname:'设备乙改名'},deviceB,f.api),/次数已用尽/);
 assert.equal(f.profile.nickname,'设备甲改名');
 await assert.rejects(()=>saveProfileChanges(before,{...before,nickname:'清空本地记录后改名'},{},f.api),/次数已用尽/);
 await saveProfileChanges(before,{...before,birthday:'02-29'},deviceB,f.api);
 assert.equal(f.profile.nickname_remain,0);assert.equal(f.profile.birthday,'2000-02-29');
});
test('partial save retries only birthday and keeps the completed rename checkpoint',async()=>{
 const f=fixture(),checkpoint={};const saveBirthday=f.api.saveBirthday;let fail=true;
 f.api.saveBirthday=async value=>{if(fail)throw new Error('birthday failed');return saveBirthday(value);};
 await assert.rejects(()=>saveProfileChanges(before,draft,checkpoint,f.api),/birthday failed/);
 assert.equal(checkpoint.nickname,'新昵称');assert.equal(f.profile.nickname_remain,4);
 fail=false;await saveProfileChanges(before,draft,checkpoint,f.api);
 assert.deepEqual(f.calls,[['nickname','新昵称'],['birthday','2000-02-29']]);
});
test('a lost POST response is reconciled from the server before any retry',async()=>{
 const f=fixture(),checkpoint={};const saveNickname=f.api.saveNickname;
 f.api.saveNickname=async value=>{await saveNickname(value);throw new Error('response lost');};
 await assert.rejects(()=>saveProfileChanges(before,draft,checkpoint,f.api),/response lost/);
 assert.equal(checkpoint.nickname,undefined);
 await saveProfileChanges(before,draft,checkpoint,f.api);
 assert.equal(f.calls.filter(([field])=>field==='nickname').length,1);
 assert.equal(f.profile.birthday,'2000-02-29');
});
test('failed reconciliation and identity changes prevent later writes',async()=>{
 const f=fixture();f.api.readProfile=async()=>{throw new Error('read failed');};
 await assert.rejects(()=>saveProfileChanges(before,draft,{},f.api),/read failed/);assert.equal(f.calls.length,0);
 f.api.readProfile=async()=>{f.changeIdentity();return f.profile;};
 await assert.rejects(()=>saveProfileChanges(before,draft,{},f.api),/登录账号已变化/);assert.equal(f.calls.length,0);
 const g=fixture(),save=g.api.saveNickname;
 g.api.saveNickname=async value=>{await save(value);g.changeIdentity();};
 await assert.rejects(()=>saveProfileChanges(before,draft,{},g.api),/登录账号已变化/);
 assert.equal(g.calls.some(([field])=>field==='birthday'),false);
});
test('invalid nickname or birthday is rejected before reading or writing',async()=>{
 const f=fixture();let reads=0;f.api.readProfile=async()=>{reads++;return f.profile;};
 for(const invalid of [{...draft,nickname:'坏😀'},{...draft,birthday:'02-30'}])await assert.rejects(()=>saveProfileChanges(before,invalid,{},f.api));
 assert.equal(reads,0);assert.equal(f.calls.length,0);
});
test('switching identity cancels the old user request and ignores its late result',async()=>{
 let authorization='account-a',finish;
 const session=createIdentitySession(()=>authorization,async signal=>new Promise(resolve=>{finish={resolve,signal};}));
 const version=session.version;const pending=session.load();
 authorization='account-b';session.syncAuthorization();
 assert.equal(finish.signal.aborted,true);assert.equal(session.isCurrent(version),false);
 finish.resolve({nickname:'账号A'});await pending;
 assert.equal(session.isCurrent(version),false);
});

test('existing API adapters save, reload, log out and switch accounts without deleting saved data',async()=>{
 const keys=['window','localStorage','sessionStorage','fetch'];
 const descriptors=new Map(keys.map(key=>[key,Object.getOwnPropertyDescriptor(globalThis,key)]));
 const storage=()=>{const values=new Map();return {getItem:key=>values.get(key)??null,setItem:(key,value)=>values.set(key,String(value)),removeItem:key=>values.delete(key)};};
 const local=storage(),session=storage();local.setItem('saved_collection','keep');
 const users={
  '1234567':{uid:'1234567',nickname:'原昵称',birthday:'2000-01-31',nickname_remain:5,profile_finished:true},
  '7654321':{uid:'7654321',nickname:'账号乙',birthday:null,nickname_remain:5,profile_finished:true},
 };
 const calls=[];
 try {
  Object.defineProperty(globalThis,'window',{configurable:true,value:{location:{href:'http://localhost/'},dispatchEvent:()=>true}});
  Object.defineProperty(globalThis,'localStorage',{configurable:true,value:local});
  Object.defineProperty(globalThis,'sessionStorage',{configurable:true,value:session});
  globalThis.fetch=async(path,options)=>{
   const body=options.body?JSON.parse(options.body):{};
   const token=options.headers.get('Authorization');
   calls.push({path,token});
   const json=value=>new Response(JSON.stringify(value),{headers:{'Content-Type':'application/json'}});
   if(path==='/api/login')return json({access_token:`local-${body.uid}`,token_type:'Bearer'});
   const uid=token?.replace('Bearer local-','');const user=users[uid];assert.ok(user,'all authenticated calls use a known fixture account');
   if(path==='/api/user/info')return json({data:{...user}});
   if(path==='/api/user/set_nickname'){user.nickname=body.nickname;user.nickname_remain--;return json('success');}
   if(path==='/api/user/set_birthday'){user.birthday=body.birthday;return json('success');}
   if(path==='/api/logout')return json('success');
   throw new Error(`Unexpected endpoint ${path}`);
  };
  const login=uid=>authApi.loginApi({username:uid,password:'fixture-only',captcha_key:'fixture-key',captcha_code:'fixture-code'},true);
  await login('1234567');assert.equal(local.getItem('remember_login'),'1');
  await saveProfileChanges(before,draft,{}, {isCurrent:()=>true,readProfile:authApi.getCurrentUserApi,saveNickname:authApi.setNicknameApi,saveBirthday:authApi.setBirthdayApi});
  const reloaded=await authApi.getCurrentUserApi();
  assert.equal(reloaded.nickname,'新昵称');assert.equal(reloaded.birthday,'2000-02-29');assert.equal(reloaded.nickname_remain,4);
  const logout=authApi.logoutApi();authStorage.clearAuthToken();await logout;
  assert.equal(authStorage.getAccessToken(),null);assert.equal(local.getItem('remember_login'),null);
  assert.equal(local.getItem('saved_collection'),'keep');assert.equal(users['1234567'].nickname,'新昵称');
  await login('7654321');const other=await authApi.getCurrentUserApi();assert.equal(other.uid,'7654321');assert.equal(other.nickname,'账号乙');
  await authApi.setNicknameApi('新昵称');assert.equal(users['7654321'].nickname,users['1234567'].nickname);
  await login('1234567');assert.equal((await authApi.getCurrentUserApi()).birthday,'2000-02-29');
  assert.equal(calls.filter(call=>call.path==='/api/user/set_nickname'&&call.token==='Bearer local-1234567').length,1);
 }finally{
  for(const [key,descriptor] of descriptors)if(descriptor)Object.defineProperty(globalThis,key,descriptor);else delete globalThis[key];
 }
});
