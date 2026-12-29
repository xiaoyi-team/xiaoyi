import assert from 'node:assert/strict';

const base = process.env.CANDY_SCALE_CHECK_BASE || 'http://115.159.121.83:8001';
async function read(path) {
  const response = await fetch(`${base}${path}`, {
    credentials: 'omit', signal: AbortSignal.timeout(15000),
  });
  assert.equal(response.status, 200, `${path}: HTTP ${response.status}`);
  return response.json();
}
function checkCover(goods) {
  const scale = goods.cover_img?.scale;
  assert.equal(typeof scale, 'number', `商品 ${goods.id} 缺少数字 scale`);
  assert(Number.isFinite(scale) && scale >= .2 && scale <= 3, `商品 ${goods.id} scale 越界`);
}
const page = await read('/candy/goods/list?page=1');
assert(Array.isArray(page.list) && page.list.length > 0, '商品列表为空');
page.list.forEach(checkCover);
const sample = [...page.list.filter(item => item.cover_img.scale !== 1), ...page.list].slice(0, 3);
for (const goods of sample) {
  const detail = await read(`/candy/goods/${goods.id}`);
  checkCover(detail);
  assert.equal(detail.cover_img.scale, goods.cover_img.scale, `商品 ${goods.id} 列表与详情 scale 不一致`);
  console.log(`商品 ${goods.id}: 列表/详情 scale=${detail.cover_img.scale} 一致`);
}
console.log(`通过：${page.list.length} 条列表记录和 ${sample.length} 个详情；仅只读检查，未修改商品。`);
