import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { registerHooks } from 'node:module';
import { pathToFileURL } from 'node:url';
import { loadEnv, loadConfigFromFile } from 'vite';

const read = file => readFileSync(new URL(file, import.meta.url), 'utf8');
export const routes = JSON.parse(read('../config/api-routes.json'));

// Node's native TS loader needs extension resolution and the Vite public variable.
export function registerApiModules(origin = routes.origin) {
  return registerHooks({
    resolve(specifier, context, next) {
      if (specifier.startsWith('.') && !/\.[a-z]+$/i.test(specifier)) {
        return next(specifier + '.ts', context);
      }
      return next(specifier, context);
    },
    load(url, context, next) {
      const result = next(url, context);
      if (!url.endsWith('/src/api/client.ts')) return result;
      const source = result.source.toString().replace('import.meta.env', JSON.stringify({ VITE_API_BASE_URL: origin }));
      return { ...result, source };
    },
  });
}

export async function checkDeployment() {
  assert.equal(routes.origin, 'https://api.xyyzl.love');
  const vercel = JSON.parse(read('../vercel.json'));
  assert.deepEqual(vercel.rewrites, [{ source: '/(.*)', destination: '/index.html' }]);
  for (const mode of ['development', 'production']) {
    const env = loadEnv(mode, process.cwd());
    assert.equal(env.VITE_API_BASE_URL?.trim().replace(/\/+$/, ''), routes.origin, mode + ': check VITE_API_BASE_URL');
    const loaded = await loadConfigFromFile({ command: mode === 'development' ? 'serve' : 'build', mode });
    assert.ok(loaded && !loaded.config.server?.proxy, mode + ': unexpected Vite proxy');
  }
}

if (process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url) {
  await checkDeployment();
  console.log('Development and production HTTPS origins, Vite and Vercel SPA fallback verified.');
}
