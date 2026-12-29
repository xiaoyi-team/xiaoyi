import test from 'node:test';
import assert from 'node:assert/strict';
import { validateNickname } from '../src/auth/nickname.ts';
import { clearAuthToken, getAccessToken } from '../src/api/client.ts';
test('accept 1 to 16 Chinese, English and numeric characters, including mixed names',()=>{
 for(const name of ['萧','a','1','月下听风','XiaoYi2026','萧逸XiaoYi520','中'.repeat(16),'A'.repeat(16),'𠮷'.repeat(16)]) assert.equal(validateNickname(name),name);
});
test('reject empty, spaces, punctuation, emoji and overlong names',()=>{
 for(const name of ['', '   ', '\t', 'a b',' 萧逸','萧逸 ','萧_逸','abc-1','a.b','月下😀','🇨🇳','1️⃣','a\n','é','中'.repeat(17)]) assert.throws(()=>validateNickname(name));
});
test('logout credential cleanup preserves saved business data',()=>{
 const localDescriptor=Object.getOwnPropertyDescriptor(globalThis,'localStorage');
 const sessionDescriptor=Object.getOwnPropertyDescriptor(globalThis,'sessionStorage');
 const storage=()=>{const values=new Map();return {getItem:k=>values.get(k)??null,setItem:(k,v)=>values.set(k,String(v)),removeItem:k=>values.delete(k)};};
 const local=storage(),session=storage();
 Object.defineProperty(globalThis,'localStorage',{configurable:true,value:local});
 Object.defineProperty(globalThis,'sessionStorage',{configurable:true,value:session});
 try {
  for(const store of [local,session]) {store.setItem('access_token','test-session-token');store.setItem('token_type','Bearer');store.setItem('saved_collection','keep');}
  local.setItem('remember_login','true');
  clearAuthToken();
  for(const store of [local,session]) {assert.equal(store.getItem('access_token'),null);assert.equal(store.getItem('token_type'),null);assert.equal(store.getItem('saved_collection'),'keep');}
  assert.equal(local.getItem('remember_login'),null);
  assert.equal(getAccessToken(),null);
 } finally {
  if(localDescriptor)Object.defineProperty(globalThis,'localStorage',localDescriptor);else delete globalThis.localStorage;
  if(sessionDescriptor)Object.defineProperty(globalThis,'sessionStorage',sessionDescriptor);else delete globalThis.sessionStorage;
 }
});
