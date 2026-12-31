import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { checkDeployment, registerApiModules, routes } from './check-api-routes.mjs';

test('Vite and Vercel use direct HTTPS with SPA fallback', checkDeployment);

const loader = registerApiModules(routes.origin + '/');
const api = await import('../src/api/client.ts');
const auth = await import('../src/api/auth.ts');
const home = await import('../src/services/home.ts');
const votes = await import('../src/pages/vote/voteApi.ts');
const wish = await import('../src/services/wishBox.ts');
const { candyApi, configureCandyApi } = await import('../src/pages/candy/candy-runtime.ts');
const sign = name => import('../src/features/xiaoYiSignIn/sign-in-' + name + '.ts');
const cms = name => import('../src/features/admin/modules/' + name + '.ts');
const [add, stat, calendar, awards, claim, quote] = await Promise.all(
  ['add', 'stat', 'calendar', 'award-list', 'award-get', 'quote'].map(sign)
);
const [users, news, pit, school, goods] = await Promise.all(
  ['users/userStatsService', 'home-announcement/announcementService', 'pit/service', 'school-vote/service', 'candy/service'].map(cms)
);
const [list, detail, write, remove, images, notice] = await Promise.all(
  ['activityList', 'activityDetail', 'activityWrite', 'activityDelete', 'activityImage', 'globalNotice']
    .map(name => cms('wish-box/' + name + 'Service'))
);
loader.deregister();

const signal = new AbortController().signal;
const current = () => true;
const uid = '1234567';
const account = { username: uid, password: crypto.randomUUID() + 'a1' };
const image = new File(['image'], 'test.png', { type: 'image/png' });
const sheet = new File(['sheet'], 'test.xlsx');
const cover = { img_key: 'demo', img_url: routes.origin + '/upload_images/test.png', thumbnail_url: routes.origin + '/upload_images/thumb.png' };
const vote = { title: 'test', description: '', options: [{ content: 'a' }, { content: 'b' }], deadline: '2027-02-01T00:00:00+08:00' };

test('service requests match the documented origin, methods and paths', async t => {
  const session = crypto.randomUUID();
  const storage = { getItem: key => key === 'access_token' ? session : null };
  for (const [name, value] of Object.entries({
    window: { location: { href: 'https://site.invalid/' } }, localStorage: storage, sessionStorage: storage,
  })) {
    const original = Object.getOwnPropertyDescriptor(globalThis, name);
    Object.defineProperty(globalThis, name, { configurable: true, value });
    t.after(() => original ? Object.defineProperty(globalThis, name, original) : Reflect.deleteProperty(globalThis, name));
  }
  configureCandyApi({ getToken: api.getAccessToken });
  const expected = new Set(Object.entries(routes).filter(([, paths]) => Array.isArray(paths))
    .flatMap(([method, paths]) => paths.map(path => method + ' ' + path.replace(/\{\w+\}/g, '1'))));
  const seen = new Set();
  const calls = [];
  // No network access. A deliberate 422 stops each call before business-specific success parsing.
  t.mock.method(globalThis, 'fetch', async (input, init) => {
    const request = new Request(input, init);
    calls.push(request);
    return Response.json({ detail: 'test' }, { status: 422 });
  });
  async function check(run, authenticated = true) {
    await assert.rejects(run);
    assert.equal(calls.length, 1, String(run));
    const request = calls.pop();
    const url = new URL(request.url);
    const key = request.method + ' ' + url.pathname;
    assert.equal(url.origin, routes.origin);
    assert.ok(expected.has(key), key);
    assert.ok(request.headers.get('authorization') === (authenticated ? 'Bearer ' + session : null), key);
    if (url.pathname === '/cms/upload/image' || url.pathname === '/candy/admin/goods/import') {
      assert.match(request.headers.get('content-type'), /^multipart\/form-data; boundary=/);
      const file = (await request.formData()).get('file');
      assert.equal(file.name, key.endsWith('/import') ? sheet.name : image.name);
    }
    seen.add(key);
    return request;
  }

  await check(() => auth.getCaptchaApi(), false);
  await check(() => auth.registerApi({ ...account, securityQuestions: Array(3).fill({ question: 'q', answer: 'a' }) }), false);
  await check(() => auth.loginApi({ ...account, captcha_key: 'mock', captcha_code: 'mock' }), false);
  await check(() => auth.getSecurityQuestionsApi(uid), false);
  await check(() => auth.verifySecurityAnswerApi({ uid, q1_ans: 'a', q2_ans: 'b', q3_ans: 'c' }), false);
  await check(() => auth.resetPasswordApi({ reset_token: 'mock', new_password: account.password }), false);
  await check(() => auth.getCurrentUserApi());
  await check(() => auth.setNicknameApi('测试'));
  await check(() => auth.setBirthdayApi('2000-01-01'));
  await check(() => auth.logoutApi());
  await check(() => users.listUserStats({ page: 1, page_size: 20, sortBy: 'sign_day' }, signal, current));
  await check(() => users.changeAdminNickname({ user_id: 1, uid, new_nickname: '测试' }, signal, current));
  await check(() => add.addSignIn(signal));
  await check(() => stat.getSignInStat(signal));
  await check(() => calendar.getSignInCalendar({ yearMonth: '2026-12' }, signal));
  await check(() => awards.getSignInAwardList(signal));
  await check(() => claim.getSignInAward(1, signal, () => {}, current));
  await check(() => quote.getSignInQuoteByDate('2026-12-01', signal));

  await check(() => home.getHomeAnnouncements(), false);
  await check(() => home.getAnnouncementPopupStatus());
  await check(() => home.recordAnnouncementRead({ announcement_id: 1, version: 1 }));
  await check(() => news.getAnnouncements(current));
  await check(() => news.createAnnouncement({}, current, () => undefined));
  await check(() => news.updateAnnouncement(1, { expected_version: 1, title: 'a' }, current));
  await check(() => news.updateAnnouncementStatus(1, { status: false }, current));
  await check(() => pit.listRecords(signal));
  await check(() => pit.saveRecord({ values: {} }, signal));
  await check(() => pit.saveRecord({ id: 1, values: {} }, signal));
  await check(() => pit.uploadEvidence(image, signal, current));
  await check(() => votes.getVotes(false, signal), false);
  await check(() => votes.getVotes(true, signal));
  const submit = await check(() => votes.submitVote(1, [2], signal));
  assert.deepEqual(await submit.json(), { option_ids: [2] });
  await check(() => school.listVotes(signal));
  await check(() => school.saveVote(vote, signal));

  await check(() => wish.getSupportRecords({}, signal), false);
  await check(() => wish.getSupportRecordDetail(1, signal), false);
  await check(() => wish.getGlobalNotice(signal), false);
  await check(() => list.listActivities({}, { signal, isAuthSessionCurrent: current }));
  await check(() => detail.getActivityDetail('1', signal), false);
  await check(() => write.writeActivity({ body: { cover_img: cover, timeline_enable: false, timeline_photo_list: [] } }, current, signal));
  await check(() => write.writeActivity({ recordId: '1', body: { title: 'test' } }, current, signal));
  await check(() => remove.deleteActivity(1, signal, current));
  await check(() => images.uploadActivityImage(image, current));
  await check(() => notice.getPublicNotice(signal), false);
  await check(() => notice.setActiveNotice(1, signal, current));

  await check(() => candyApi.list({ page: 1 }));
  await check(() => candyApi.detail(1));
  const collect = await check(() => candyApi.toggleCollect(1));
  assert.equal(new URL(collect.url).search, '?goods_id=1');
  await check(() => candyApi.updateOwn({ goods_id: 1, count: 1, total_value: 1, own_status: 1 }));
  await check(() => candyApi.myOwn());
  await check(() => goods.listGoods({ keyword: '测试', page: 1 }, signal));
  await check(() => goods.getGoods(1, signal));
  await check(() => goods.saveGoods({ values: {} }, signal));
  await check(() => goods.saveGoods({ id: 1, values: {} }, signal));
  await check(() => goods.removeGoods(1, signal));
  await check(() => goods.uploadCover(image, signal, current));
  await check(() => goods.importGoods(sheet, signal, current));
  await check(() => goods.downloadTemplate(signal, current));

  // Exercise the non-JSON responses and a business error without sending requests.
  const mockFetch = globalThis.fetch.mock;
  mockFetch.mockImplementationOnce(async () => new Response('image', {
    headers: { 'Content-Type': 'image/png', XCaptchaKey: 'fixture' },
  }));
  const captcha = await auth.getCaptchaApi();
  URL.revokeObjectURL(captcha.imageUrl);
  assert.equal(captcha.captcha_key, 'fixture');

  mockFetch.mockImplementationOnce(async () => Response.json({ detail: 'test' }, {
    status: 400, headers: { 'X-Biz-Code': 'AWARD_001' },
  }));
  await assert.rejects(claim.getSignInAward(1, signal, () => {}, current),
    error => error.status === 400 && error.bizCode === 'AWARD_001');

  mockFetch.mockImplementationOnce(async () => new Response('fixture', {
    headers: { 'Content-Type': 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' },
  }));
  assert.equal((await goods.downloadTemplate(signal, current)).size, 7);

  // These belong to a page-level fetch and a documented, currently unused endpoint.
  const character = readFileSync(new URL('../src/pages/XiaoYiCharacter.tsx', import.meta.url), 'utf8');
  assert.ok(character.includes('fetch(`${getApiBaseUrl()}/api/v1/character-dialogues/random`'));
  assert.deepEqual([...expected].filter(key => !seen.has(key)), ['GET /api/admin/test-read', 'GET /api/v1/character-dialogues/random']);
});
