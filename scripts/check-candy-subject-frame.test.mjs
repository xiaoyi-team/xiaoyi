import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { registerHooks } from 'node:module';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import ts from 'typescript';
import { findSubjectFrame, loadSubjectFrame } from '../src/pages/candy/subjectFrame.ts';

const resolver = registerHooks({
  resolve(specifier, context, next) {
    if (context.parentURL?.endsWith('/ProductArtwork.tsx') && specifier === './subjectFrame') {
      return next('./subjectFrame.ts', context);
    }
    return next(specifier, context);
  },
  load(url, context, next) {
    if (url.endsWith('/ProductArtwork.tsx')) return {
      format: 'module', shortCircuit: true,
      source: ts.transpileModule(readFileSync(new URL(url), 'utf8'), {
        compilerOptions: { jsx: ts.JsxEmit.ReactJSX, module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2023 },
      }).outputText,
    };
    return next(url, context);
  },
});
const { default: ProductArtwork } = await import('../src/pages/candy/ProductArtwork.tsx');
resolver.deregister();

test('list and detail keep ordinary image loading even while subject analysis is enabled', () => {
  for (const frameSubject of [false, true]) {
    const html = renderToStaticMarkup(createElement(ProductArtwork, {
      src: 'https://api.xyyzl.love/upload_images/product.png', frameSubject,
    }));
    assert.doesNotMatch(html, /crossorigin=/i);
    assert.doesNotMatch(html, /display:none/);
    assert.match(html, /<img[^>]*src="https:\/\/api\.xyyzl\.love\/upload_images\/product.png"/);
  }
});

test('subject framing leaves the administrator crop and scale intact', () => {
  const html = renderToStaticMarkup(createElement(ProductArtwork, {
    src: '/material.png', frameSubject: true, scale: 1.4, posX: 20, posY: 60,
  }));
  assert.match(html, /object-position:20% 60%/);
  assert.match(html, /transform:scale\(1.4\)/);
  assert.match(html, /transform-origin:20% 60%/);
});

function material(width, height, box, transparent = false) {
  const data = new Uint8ClampedArray(width * height * 4);
  for (let y = 0; y < height; y++) for (let x = 0; x < width; x++) {
    const inside = box && x >= box[0] && y >= box[1] && x < box[2] && y < box[3];
    data.set(inside ? [70, 80, 90, 255] : [255, 255, 255, transparent ? 0 : 255], (y * width + x) * 4);
  }
  return data;
}

test('white and transparent outer margins fit the complete, off-center subject inside the square', () => {
  for (const transparent of [false, true]) {
    const frame = findSubjectFrame(material(100, 100, [10, 30, 50, 80], transparent), 100, 100);
    assert.ok(frame.width > 100);
    const x1 = frame.left + .1 * frame.width, x2 = frame.left + .5 * frame.width;
    const y1 = frame.top + .3 * frame.height, y2 = frame.top + .8 * frame.height;
    assert.ok(x1 >= 5 && y1 >= 5 && x2 <= 95 && y2 <= 95);
    assert.ok(Math.abs((x1 + x2) / 2 - 50) < 1e-9);
    assert.ok(Math.abs((y1 + y2) / 2 - 50) < 1e-9);
  }
});

test('tall material keeps its natural aspect ratio and fits both ends', () => {
  const frame = findSubjectFrame(material(100, 160, [25, 20, 75, 140]), 100, 160);
  assert.equal(frame.height / frame.width, 1.6);
  assert.ok(frame.top + 20 / 160 * frame.height >= 5);
  assert.ok(frame.top + 140 / 160 * frame.height <= 95);
});

test('full images, blank materials and isolated noise retain the original framing', () => {
  assert.equal(findSubjectFrame(material(100, 100, [0, 0, 100, 100]), 100, 100), null);
  assert.equal(findSubjectFrame(material(100, 100, null), 100, 100), null);
  assert.equal(findSubjectFrame(material(100, 100, [40, 40, 42, 42]), 100, 100), null);
});

function browserProbe(t, fail) {
  const previousDocument = globalThis.document;
  const previousImage = globalThis.Image;
  let drawn, probe;
  globalThis.document = {
    baseURI: 'http://localhost:5173/',
    createElement: () => ({ getContext: () => ({
      drawImage: image => { drawn = image; },
      getImageData: () => {
        if (!drawn.analysis) throw new Error('Cross-origin pixels are unavailable');
        return { data: material(100, 100, [25, 25, 75, 75]) };
      },
    }) }),
  };
  globalThis.Image = class {
    analysis = true;
    naturalWidth = 100;
    naturalHeight = 100;
    constructor() { probe = this; }
    set src(value) {
      this.currentSrc = value;
      queueMicrotask(() => fail ? this.onerror?.() : this.onload?.());
    }
  };
  t.after(() => { globalThis.document = previousDocument; globalThis.Image = previousImage; });
  return () => probe;
}

test('blocked analysis preserves the displayed image source, loading mode and visibility', async t => {
  const probe = browserProbe(t, true);
  const image = {
    src: 'https://api.xyyzl.love/upload_images/cors-failure.png',
    naturalWidth: 100, naturalHeight: 100, style: {},
  };
  assert.equal(await loadSubjectFrame(image), null);
  assert.equal(probe().crossOrigin, 'anonymous');
  assert.equal(image.crossOrigin, undefined);
  assert.equal(image.src, 'https://api.xyyzl.love/upload_images/cors-failure.png');
  assert.deepEqual(image.style, {});
});

test('legacy uploads use HTTPS only for analysis and retain the ordinary image request', async t => {
  const probe = browserProbe(t, false);
  const image = {
    src: 'http://115.159.121.83:8001/upload_images/legacy-padding.png',
    naturalWidth: 100, naturalHeight: 100,
  };
  const frame = await loadSubjectFrame(image);
  assert.ok(frame.width > 100);
  assert.equal(probe().currentSrc, 'https://api.xyyzl.love/upload_images/legacy-padding.png');
  assert.equal(image.src, 'http://115.159.121.83:8001/upload_images/legacy-padding.png');
  assert.equal(image.crossOrigin, undefined);
});
