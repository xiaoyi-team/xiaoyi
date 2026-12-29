import test from 'node:test';
import assert from 'node:assert/strict';
import { registerHooks } from 'node:module';
import { readFileSync } from 'node:fs';
import ts from 'typescript';
import { createElement as h } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';

const resolver = registerHooks({
  resolve(specifier, context, next) { try { return next(specifier, context); } catch (error) {
    if (error.code === 'ERR_MODULE_NOT_FOUND' && specifier.startsWith('.') && !/\.[a-z]+$/i.test(specifier)) {
      try { return next(specifier + '.ts', context); } catch { return next(specifier + '.tsx', context); }
    } throw error;
  } },
  load(url, context, next) {
    if (url.endsWith('.tsx')) return { format: 'module', shortCircuit: true, source: ts.transpileModule(readFileSync(new URL(url), 'utf8'), { compilerOptions: { jsx: ts.JsxEmit.ReactJSX, module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2023 } }).outputText };
    return next(url, context);
  },
});
const { default: Page } = await import('../src/features/admin/modules/users/pages/UserStatsPage.tsx');
const { createAdminQueryScope } = await import('../src/features/admin/query/adminQueryScope.ts');
const { AdminQueryScopeContext } = await import('../src/features/admin/query/useAdminQueryScope.ts');
const { ApiError } = await import('../src/api/client.ts');
resolver.deregister();

function render(data, error) {
  const client = new QueryClient(), scope = createAdminQueryScope(client, () => true);
  const key = scope.key('users', 'stats', { page: 1, page_size: 20, sortBy: 'register_time' });
  if (data) client.setQueryData(key, data);
  if (error) client.getQueryCache().find({ queryKey: key, exact: true }).setState({ status: 'error', error });
  try { return renderToStaticMarkup(h(QueryClientProvider, { client }, h(AdminQueryScopeContext.Provider, { value: scope }, h(Page)))); }
  finally { client.clear(); }
}
const row = { user_id: 1, uid: '0123456', nickname: '待处理昵称', nickname_remain: 0, register_time: null, sign_day: 0, badge_count: 0, collect_count: 0 };

test('page renders nickname, remaining quota, search and edit controls with backend pagination', () => {
  const html = render({ list: [row], total: 41, page: 2, page_size: 20, pages: 3 });
  for (const text of ['0123456', '待处理昵称', '剩余自主改名次数', '按UID或昵称搜索', '修改昵称', '注册时间从新到旧', '用户ID', '登录UID', '注册时间', '累计签到天数', '已领取徽章数量', '谷子收藏数量', '共 41 人', '—', 'ant-pagination-item-active']) assert.ok(html.includes(text), text);
  assert.ok(!html.includes('暂无用户统计'));
});

test('remote page distinguishes initial loading from an empty database', () => {
  assert.ok(render().includes('正在加载用户统计'));
  const html = render({ list: [], total: 0, page: 1, page_size: 20, pages: 0 });
  assert.ok(html.includes('暂无用户统计')); assert.ok(!html.includes('正在加载用户统计'));
});

test('remote page hides cached rows on permission and parameter errors', () => {
  for (const [status, title] of [[403, '没有查看用户统计的权限'], [400, '请求参数错误']]) {
    const html = render({ list: [row], total: 1, page: 1, page_size: 20, pages: 1 }, new ApiError('controlled failure', status));
    assert.ok(html.includes(title)); assert.ok(!html.includes('0123456')); assert.ok(!html.includes('待处理昵称'));
  }
});
