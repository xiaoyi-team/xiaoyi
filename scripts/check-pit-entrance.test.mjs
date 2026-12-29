import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { registerHooks } from 'node:module';
import ts from 'typescript';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { MemoryRouter } from 'react-router';

const dataModule = source => 'data:text/javascript,' + encodeURIComponent(source);
const resolver = registerHooks({
  resolve(specifier, context, next) {
    if (context.parentURL?.endsWith('/PitEntrance.tsx') && specifier === './lib/useSceneBackground') {
      return { shortCircuit: true, url: dataModule(`export function useSceneBackground(source) {
        const kind=source.includes('monitor')?'monitor':'background';
        globalThis.__pitSources.push(source);
        const state=globalThis.__pitStates[kind];
        return {...state,backgroundProps:{'data-scene-hidden':!state.showBackground||undefined}};
      }`) };
    }
    if (/\.(png|webp|svg)$/.test(specifier)) return { shortCircuit: true,
      url: dataModule('export default '+JSON.stringify('/test-assets/'+specifier.split('/').at(-1))) };
    if (specifier.endsWith('.css')) return { shortCircuit: true, url: dataModule('export {}') };
    try { return next(specifier, context); } catch (error) {
      if (error.code === 'ERR_MODULE_NOT_FOUND' && specifier.startsWith('.') && !/\.[a-z]+$/i.test(specifier)) {
        try { return next(specifier+'.ts', context); } catch { return next(specifier+'.tsx', context); }
      } throw error;
    }
  },
  load(url, context, next) {
    if (url.endsWith('.tsx')) return { format: 'module', shortCircuit: true,
      source: ts.transpileModule(readFileSync(new URL(url),'utf8').replaceAll('import.meta.env.BASE_URL',JSON.stringify('/')), {
        compilerOptions:{jsx:ts.JsxEmit.ReactJSX,module:ts.ModuleKind.ESNext,target:ts.ScriptTarget.ES2023},
      }).outputText };
    return next(url,context);
  },
});
const {default:Entrance}=await import('../src/PitEntrance.tsx');
resolver.deregister();
const loaded={pending:false,showBackground:true};
const pending={pending:true,showBackground:false};
const failed={pending:false,showBackground:false};
function render(background,monitor,mobile=false) {
  globalThis.__pitSources=[];
  globalThis.__pitStates={background,monitor};
  const html=renderToStaticMarkup(createElement(MemoryRouter,null,
    createElement(Entrance,{mobile,onEnter:()=>{}})));
  return {html,sources:globalThis.__pitSources};
}
function backgroundTag(html) {
  return html.match(/<img\b[^>]*class="pit-entrance-background"[^>]*>/)[0];
}

test('background and monitor stay hidden until both images have decoded, in either order',()=>{
  for(const [background,monitor] of [[loaded,pending],[pending,loaded],[pending,pending]]) {
    const {html}=render(background,monitor);
    assert.match(backgroundTag(html),/data-scene-hidden="true"/);
    assert.match(html,/<div data-scene-hidden="true" inert=""/);
    assert.ok(html.includes('正在加载场景'));
  }
});

test('completed desktop/mobile entrance appears together with the correct replacement monitor',()=>{
  for(const mobile of [false,true]) {
    const {html,sources}=render(loaded,loaded,mobile);
    assert.doesNotMatch(backgroundTag(html),/data-scene-hidden/);
    assert.match(backgroundTag(html),/src="\/test-assets\/pit-clean-background\.webp"/);
    assert.ok(sources.includes('/test-assets/'+(mobile?'mobile-monitor.png':'desktop-monitor.png')));
    assert.ok(html.includes('进入维修区讯号系统'));
    assert.ok(!html.includes('正在加载场景'));
    assert.ok(!html.includes('入口图片加载失败'));
  }
});

test('a failed image keeps the entrance hidden and provides recovery',()=>{
  for(const [background,monitor] of [[loaded,failed],[failed,loaded]]) {
    const {html}=render(background,monitor);
    assert.match(backgroundTag(html),/data-scene-hidden="true"/);
    assert.ok(html.includes('入口图片加载失败'));
    assert.ok(html.includes('重新加载'));
    assert.ok(!html.includes('正在加载场景'));
  }
});

test('entrance background stays within its download budget',()=>{
  const background=readFileSync(new URL('../src/assets/pit-entrance/pit-clean-background.webp',import.meta.url));
  assert.equal(background.toString('ascii',0,4),'RIFF');
  assert.equal(background.toString('ascii',8,12),'WEBP');
  assert.ok(background.length<1_000_000,'use an optimized background instead of the multi-megabyte source PNG');
});
