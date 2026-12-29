import test from 'node:test';
import assert from 'node:assert/strict';
import { registerHooks } from 'node:module';
import { QueryClient, isCancelledError } from '@tanstack/react-query';

const resolver = registerHooks({ resolve(specifier, context, next) {
  try { return next(specifier, context); } catch (error) {
    if (error.code === 'ERR_MODULE_NOT_FOUND' && specifier.startsWith('.') && !/\.[a-z]+$/i.test(specifier)) return next(specifier + '.ts', context);
    throw error;
  }
} });
const { listUserStats, changeAdminNickname } = await import('../src/features/admin/modules/users/userStatsService.ts');
const { createAdminQueryScope } = await import('../src/features/admin/query/adminQueryScope.ts');
const { ApiError } = await import('../src/api/client.ts');
resolver.deregister();

const params = { page: 1, page_size: 20, sortBy: 'register_time' };
const row = { user_id: 1, uid: '0123456', register_time: null, sign_day: 0, badge_count: 0, collect_count: 0 };
const page = { list: [row], total: 1, page: 1, page_size: 20, pages: 1 };
const signal = () => new AbortController().signal;
const json = (data, status = 200) => new Response(JSON.stringify(data), { status, headers: { 'Content-Type': 'application/json' } });

async function withBrowser(run) {
  const keys = ['localStorage', 'sessionStorage', 'window', 'fetch'];
  const descriptors = new Map(keys.map(key => [key, Object.getOwnPropertyDescriptor(globalThis, key)]));
  const store = () => { const data = new Map(); return { getItem: key => data.get(key) ?? null, setItem: (key, value) => data.set(key, String(value)), removeItem: key => data.delete(key) }; };
  const session = store(); session.setItem('access_token', 'local-test-token'); session.setItem('token_type', 'Bearer');
  Object.defineProperty(globalThis, 'localStorage', { configurable: true, value: store() });
  Object.defineProperty(globalThis, 'sessionStorage', { configurable: true, value: session });
  Object.defineProperty(globalThis, 'window', { configurable: true, value: { location: { href: 'http://localhost/' }, dispatchEvent: () => true } });
  try { await run(); } finally {
    for (const [key, descriptor] of descriptors) if (descriptor) Object.defineProperty(globalThis, key, descriptor); else delete globalThis[key];
  }
}

test('remote service sends pagination, both sorts and current credentials without dropping zero/null values', () => withBrowser(async () => {
  for (const query of [params, { ...params, page: 3, sortBy: 'sign_day' }]) {
    globalThis.fetch = async (url, options) => {
      assert.equal(url, `/api/cms/admin/user_stat_list?${new URLSearchParams(query)}`);
      assert.equal(options.method, 'GET');
      assert.equal(options.headers.get('Authorization'), 'Bearer local-test-token');
      return json(page);
    };
    assert.deepEqual(await listUserStats(query, signal(), () => true), page);
  }
}));

test('remote service accepts an empty database and rejects malformed pagination envelopes', () => withBrowser(async () => {
  const empty = { list: [], total: 0, page: 1, page_size: 20, pages: 0 };
  globalThis.fetch = async () => json(empty);
  assert.deepEqual(await listUserStats(params, signal(), () => true), empty);
  for (const value of [null, { ...page, list: null }, { ...page, total: '1' }, { ...page, page: 1.5 }, { ...page, page_size: null }, { ...page, pages: '1' }]) {
    globalThis.fetch = async () => json(value);
    await assert.rejects(() => listUserStats(params, signal(), () => true), /响应格式不正确/);
  }
}));

test('nickname/UID keywords preserve Unicode and pagination; blank searches omit the filter', () => withBrowser(async () => {
  for (const keyword of ['  萧逸123  ', '0123456', '   ']) {
    globalThis.fetch = async (url) => {
      const query = new URL(url, 'http://localhost').searchParams;
      assert.equal(query.get('keyword'), keyword.trim() || null);
      assert.equal(query.get('page'), '3');
      assert.equal(query.get('sortBy'), 'sign_day');
      return json(page);
    };
    await listUserStats({...params, page:3, sortBy:'sign_day', keyword}, signal(), () => true);
  }
}));

test('administrator rename uses only the dedicated endpoint, allowing duplicates and zero remaining quota', () => withBrowser(async () => {
  let requests = 0;
  const user = {...row, nickname:'旧昵称', nickname_remain:0};
  const secondUser = {...user, user_id:2, uid:'1234567'};
  const users = [user, secondUser];
  globalThis.fetch = async (url, options) => {
    const target = users[requests++];
    assert.equal(url, '/api/cms/admin/nickname/change');
    assert.equal(options.method, 'POST');
    assert.equal(options.headers.get('Authorization'), 'Bearer local-test-token');
    assert.equal(options.headers.get('Content-Type'), 'application/json');
    const body = JSON.parse(options.body);
    assert.deepEqual(body, {user_id:target.user_id,uid:target.uid,new_nickname:'同名用户',reason:'违规昵称处理'});
    assert.equal('nickname_remain' in body, false);
    target.nickname = body.new_nickname;
    return json({nickname:target.nickname,nickname_remain:target.nickname_remain});
  };
  for(const {user_id, uid} of users) {
    await changeAdminNickname({user_id,uid,new_nickname:'同名用户',reason:' 违规昵称处理 '}, signal(), () => true);
  }
  assert.equal(requests,2);
  assert.ok(users.every(target => target.nickname === '同名用户' && target.nickname_remain === 0));
}));

test('administrator rename sends legal nicknames unchanged, counting Unicode code points', () => withBrowser(async () => {
  const names = ['张', '张三', '複禮', 'Maruko', 'Maruko123', '张三A2026', '二〇二六', '𠮷'.repeat(16)];
  const submitted = [];
  globalThis.fetch = async (_url, options) => {
    submitted.push(JSON.parse(options.body).new_nickname);
    return json({code:200});
  };
  for (const name of names) {
    await changeAdminNickname({user_id:1,uid:'0123456',new_nickname:name}, signal(), () => true);
  }
  assert.deepEqual(submitted, names);
}));

test('invalid names and retired administrator sessions never send rename requests', () => withBrowser(async () => {
  let requests=0;
  globalThis.fetch=async()=>{requests++;return json({});};
  const valid={user_id:1,uid:'0123456',new_nickname:'有效昵称'};
  for(const name of ['', '   ', '带 空格', '表情😀', '昵称!', '昵⼀称', '昵𖿢称', '昵称\n', '𠮷'.repeat(17)]) {
    await assert.rejects(()=>changeAdminNickname({...valid,new_nickname:name},signal(),()=>true), undefined, JSON.stringify(name));
  }
  await assert.rejects(()=>changeAdminNickname({...valid,user_id:0},signal(),()=>true));
  await assert.rejects(()=>changeAdminNickname(valid,signal(),()=>false),isCancelledError);
  const controller=new AbortController();controller.abort();
  await assert.rejects(()=>changeAdminNickname(valid,controller.signal,()=>true),isCancelledError);
  assert.equal(requests,0);
}));

test('administrator rename retains permission/validation errors for the editor', () => withBrowser(async () => {
  for(const status of [403,422]) {
    globalThis.fetch=async()=>json({detail:'controlled failure'},status);
    await assert.rejects(()=>changeAdminNickname({user_id:1,uid:'0123456',new_nickname:'新昵称'},signal(),()=>true),error=>error instanceof ApiError&&error.status===status);
  }
  globalThis.fetch=async()=>json({code:403,msg:'拒绝管理员改名'});
  await assert.rejects(()=>changeAdminNickname({user_id:1,uid:'0123456',new_nickname:'新昵称'},signal(),()=>true),/拒绝管理员改名/);
  globalThis.fetch=async()=>json({success:false});
  await assert.rejects(()=>changeAdminNickname({user_id:1,uid:'0123456',new_nickname:'新昵称'},signal(),()=>true),/未成功/);
}));

test('remote service exposes parameter and permission failures with their HTTP status', () => withBrowser(async () => {
  for (const status of [400, 403, 500]) {
    globalThis.fetch = async () => json({ detail: 'controlled failure' }, status);
    await assert.rejects(() => listUserStats(params, signal(), () => true), error => error instanceof ApiError && error.status === status);
  }
}));

test('scoped remote requests isolate accounts and discard a response arriving after an account switch', () => withBrowser(async () => {
  const client = new QueryClient(); let authorized = true;
  const scope = createAdminQueryScope(client, () => authorized);
  const other = createAdminQueryScope(client, () => true);
  const key = scope.key('users', 'stats', params);
  try {
    globalThis.fetch = async () => json(page);
    await client.fetchQuery({ queryKey: key, queryFn: ({ signal }) => scope.query(signal, s => listUserStats(params, s, scope.isCurrent)) });
    assert.deepEqual(client.getQueryData(key), page);
    assert.equal(client.getQueryData(other.key('users', 'stats', params)), undefined);
    let finish;
    globalThis.fetch = () => new Promise(resolve => { finish = resolve; });
    const pending = scope.query(signal(), s => listUserStats(params, s, scope.isCurrent));
    authorized = false; finish(json(page));
    await assert.rejects(() => pending, isCancelledError);
    await scope.dispose();
    assert.equal(client.getQueryData(key), undefined);
    await assert.rejects(() => scope.query(signal(), s => listUserStats(params, s, scope.isCurrent)), isCancelledError);
  } finally { client.clear(); }
}));
