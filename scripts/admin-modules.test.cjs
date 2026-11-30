const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");
const ts = require("typescript");
const { webcrypto } = require("node:crypto");
const root = path.resolve(__dirname, "..");
function load(relative, overrides = {}) {
  const filename = path.join(root, relative);
  const source = fs
    .readFileSync(filename, "utf8")
    .replace(/import\.meta\.env\?\.VITE_API_BASE_URL/, '"https://api.test"');
  const code = ts.transpileModule(source, {
    compilerOptions: {
      module: ts.ModuleKind.CommonJS,
      target: ts.ScriptTarget.ES2022,
      jsx: ts.JsxEmit.ReactJSX,
    },
  }).outputText;
  const module = { exports: {} };
  const localRequire = (name) => {
    if (overrides.require) return overrides.require(name);
    if (!name.startsWith(".")) return require(name);
    const resolved = path.resolve(path.dirname(filename), name);
    return load(
      path.relative(
        root,
        resolved + (fs.existsSync(resolved + ".ts") ? ".ts" : ".tsx"),
      ),
    );
  };
  vm.runInNewContext(
    code,
    {
      module,
      exports: module.exports,
      require: localRequire,
      URL,
      URLSearchParams,
      Headers,
      Response,
      Request,
      Blob,
      FormData,
      Event,
      AbortController,
      crypto: webcrypto,
      ...overrides,
    },
    { filename },
  );
  return module.exports;
}
const servicePath = (module) =>
  `src/features/admin/modules/${module}/service.ts`;
function service(module, reply) {
  const calls = [];
  const exports = load(servicePath(module), {
    require: () => ({
      apiRequest: async (url, options) => {
        calls.push({ url, options });
        return typeof reply === "function" ? reply(url, options) : reply;
      },
    }),
  });
  return { exports, calls };
}
test("all five modules assemble static entries and detail routes", () => {
  const { assembleModules } = load("src/features/admin/assembleModules.ts");
  const { moduleRegistry } = load("src/features/admin/moduleRegistry.ts");
  const assembled = assembleModules(moduleRegistry);
  assert.deepEqual(Array.from(assembled.moduleLinks, ({ id }) => id).sort(), [
    "candy",
    "home-announcement",
    "pit",
    "school-vote",
    "wish-box",
  ]);
  assert.equal(assembled.routes.length, 29);
  assert.equal(assembled.menuGroups.flatMap((group) => group.links).length, 20);
  for (const route of [
    "wish-box/activities/:recordId/edit",
    "home-announcement/:id",
    "candy/import",
    "candy/goods/new",
    "pit/images",
    "pit/status",
    "school-vote/results",
    "school-vote/votes/:id",
  ])
    assert.ok(assembled.routes.some((item) => item.path === route));
});
test("candy list preserves server pagination and uses the core proxy", async () => {
  const { exports, calls } = service("candy", {
    list: [],
    total: 0,
    size: 16,
    page: 2,
    pages: 0,
  });
  const signal = new AbortController().signal;
  await exports.listGoods(
    { keyword: "星光", category: "徽章", page: 2 },
    signal,
  );
  const url = new URL(calls[0].url, "https://site.test");
  assert.equal(url.pathname, "/api/candy/goods/list");
  assert.equal(url.searchParams.get("page"), "2");
  assert.equal(url.searchParams.get("category"), "徽章");
  assert.equal(calls[0].options.signal, signal);
});
test("candy admin save/delete/import use documented methods without multipart headers", async () => {
  const { exports, calls } = service("candy", { code: 200 });
  const signal = new AbortController().signal;
  await exports.saveGoods({ values: { goods_name: "测试" } }, signal);
  await exports.saveGoods({ id: 9, values: { goods_name: "测试" } }, signal);
  await exports.removeGoods(9, signal);
  await exports.importGoods(new Blob(["fixture"]), signal);
  assert.deepEqual(
    calls.map((call) => [call.url, call.options.method]),
    [
      ["/api/candy/admin/goods/add", "POST"],
      ["/api/candy/admin/goods/9", "PUT"],
      ["/api/candy/admin/goods/9", "DELETE"],
      ["/api/candy/admin/goods/import", "POST"],
    ],
  );
  assert.equal(calls[3].options.headers, undefined);
  assert.ok(calls[3].options.body instanceof FormData);
});
test("pit saves and evidence upload preserve correct gateways and body", async () => {
  const { exports, calls } = service("pit", (url) =>
    url.includes("upload")
      ? { img_url: "https://images.test/test.png" }
      : { success: true, record: { id: 7 } },
  );
  const signal = new AbortController().signal;
  await exports.saveRecord(
    { id: 7, values: { title: "事件", handling_status: null } },
    signal,
  );
  await exports.uploadEvidence(new Blob(["image"]), signal);
  assert.equal(calls[0].url, "/api/v1/cms/rights-records/7");
  assert.equal(calls[0].options.method, "POST");
  assert.equal(JSON.parse(calls[0].options.body).handling_status, null);
  assert.equal(calls[1].url, "/api/cms/upload/image");
  assert.equal(calls[1].options.headers, undefined);
});
test("vote validation aligns Unicode counts, duplicates, IDs, and Beijing time", async () => {
  const { exports, calls } = service("school-vote", {
    success: true,
    vote: { id: 5 },
  });
  const input = {
    vote_id: 5,
    title: "😀".repeat(15),
    description: "介绍",
    selection_mode: "multiple",
    options: [{ id: 11, content: " A ", vote_count: 99 }, { content: "B" }],
    deadline: "2026-12-31T20:00:00+08:00",
  };
  exports.validateVote(input);
  assert.throws(() =>
    exports.validateVote({ ...input, title: "😀".repeat(16) }),
  );
  assert.throws(() =>
    exports.validateVote({
      ...input,
      options: [{ content: "A" }, { content: " a " }],
    }),
  );
  await exports.saveVote(input, new AbortController().signal);
  const body = JSON.parse(calls[0].options.body);
  assert.deepEqual(body.options, [{ id: 11, content: "A" }, { content: "B" }]);
  assert.equal(body.vote_id, 5);
  assert.equal(calls[0].url, "/api/v1/cms/votes/save");
  assert.equal(
    exports.beijingInput("2026-12-31T12:00:00Z"),
    "2026-12-31T20:00",
  );
});
function storage() {
  const map = new Map();
  return {
    getItem: (key) => map.get(key) ?? null,
    setItem: (key, value) => map.set(key, String(value)),
    removeItem: (key) => map.delete(key),
  };
}
test("blob responses preserve bytes and 403 never logs the user out", async () => {
  const localStorage = storage(),
    sessionStorage = storage();
  let reply = new Response(new Uint8Array([0, 1, 255, 128]), {
    headers: { "content-type": "application/octet-stream" },
  });
  let events = 0;
  const client = load("src/api/client.ts", {
    localStorage,
    sessionStorage,
    window: {
      location: { href: "https://site.test" },
      dispatchEvent: () => events++,
    },
    fetch: async () => reply,
  });
  client.setAuthToken("test-token");
  const file = await client.apiRequest("/template", {
    baseUrl: "",
    responseType: "blob",
  });
  assert.deepEqual(
    [...new Uint8Array(await file.arrayBuffer())],
    [0, 1, 255, 128],
  );
  reply = new Response(JSON.stringify({ detail: "无权限" }), {
    status: 403,
    headers: { "content-type": "application/json" },
  });
  await assert.rejects(
    client.apiRequest("/template", { baseUrl: "", responseType: "blob" }),
    (error) => error.status === 403 && error.message === "无权限",
  );
  assert.equal(client.getAccessToken(), "test-token");
  assert.equal(events, 0);
  reply = new Response(JSON.stringify({ detail: "认证失效" }), {
    status: 401,
    headers: { "content-type": "application/json" },
  });
  await assert.rejects(
    client.apiRequest("/template", { baseUrl: "", responseType: "blob" }),
    (error) => error.status === 401,
  );
  assert.equal(client.getAccessToken(), null);
  assert.equal(events, 1);
});
test("disposed admin scopes discard late query results", async () => {
  const { QueryClient } = require("@tanstack/react-query");
  const { createAdminQueryScope } = load(
    "src/features/admin/query/adminQueryScope.ts",
  );
  const client = new QueryClient();
  const scope = createAdminQueryScope(client, () => true);
  let resolve;
  const task = scope.query(
    new AbortController().signal,
    () =>
      new Promise((done) => {
        resolve = done;
      }),
  );
  await scope.dispose();
  resolve("old session");
  await assert.rejects(task);
  assert.equal(scope.isCurrent(), false);
});


test("login preserves safe return paths, including admin deep links", () => {
  const { buildLoginPath, getSafeRedirect } = load("src/auth/navigation.ts", { require: () => ({}) });
  const target = { pathname: "/admin/candy/goods", search: "?x=1", hash: "#results" };
  const loginUrl = new URL(buildLoginPath(target), "https://site.test");
  assert.equal(loginUrl.pathname, "/login");
  assert.equal(getSafeRedirect(loginUrl.searchParams.get("redirect")), "/admin/candy/goods?x=1#results");
  for (const path of ["/admin", "/%61dmin/pit", "/candy?archive=1", "/school-vote?voteList=1"]) {
    assert.equal(getSafeRedirect(path), path);
  }
  for (const invalid of [undefined, "https://evil.test", "//evil.test", "/%5Cevil.test", "/login?redirect=/admin"]) {
    assert.equal(getSafeRedirect(invalid), "/home");
  }
});

test("home admin entry requires a current confirmed administrator grant", () => {
  const React = require("react");
  const { renderToStaticMarkup } = require("react-dom/server");
  const grant = load("src/auth/adminGrant.ts");
  for (const [state, expected] of [
    [{ isLogin: true, user: { is_admin: true }, adminGrant: { isCurrent: () => true } }, true],
    [{ isLogin: true, user: { is_admin: false }, adminGrant: { isCurrent: () => true } }, false],
    [{ isLogin: true, user: { is_admin: true }, adminGrant: { isCurrent: () => false } }, false],
    [{ isLogin: true, user: { is_admin: true }, adminGrant: { isCurrent: () => true }, reconfirmingIdentity: true }, false],
    [{ isLogin: false, user: null, adminGrant: null }, false],
  ]) {
    const auth = { initializing: false, isAuthenticated: state.isLogin, isLoading: false, reconfirmingIdentity: false, logout: async () => {}, ...state };
    const { default: HomePage } = load("src/pages/HomePage.tsx", { require: name => {
      if (name === "../auth/AuthContext") return { useAuth: () => auth };
      if (name === "../auth/adminGrant") return grant;
      if (name === "react-router") return { useNavigate: () => () => {}, Link: ({to,children,...props}) => React.createElement("a",{...props,href:to},children) };
      return require(name);
    } });
    const html = renderToStaticMarkup(React.createElement(HomePage));
    assert.equal(html.includes('href="/admin"'), expected);
  }
});
