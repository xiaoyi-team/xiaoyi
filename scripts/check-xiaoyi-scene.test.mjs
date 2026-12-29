import test from 'node:test';
import assert from 'node:assert/strict';
import { safeGround, isSafeFoot, nearestSafeFoot, landingPosition, characterFrame } from '../src/pages/xiaoYiSceneGeometry.ts';
const distance=(a,b)=>Math.hypot((a.x-b.x)*1920,(a.y-b.y)*1080);
const actor=(foot,origin=.9)=>({x:(foot.x-characterFrame.footX)/characterFrame.width,y:(foot.y-origin)/characterFrame.height});
const sole=(position,origin=.9)=>({x:characterFrame.footX+position.x*characterFrame.width,y:origin+position.y*characterFrame.height});

test('left, front and broad right floor positions remain available',()=>{
 for(const p of [{x:.1,y:.9},{x:.2,y:.95},{x:.53,y:.98},
  {x:.78,y:.9},{x:.88,y:.86},{x:.925,y:.97}]) {
  assert.ok(isSafeFoot(p),JSON.stringify(p));
  assert.deepEqual(nearestSafeFoot(p),p);
 }
});

test('narrow coffee-table ends and caster edges reject drops and saved positions',()=>{
 for(const foot of [{x:.195,y:.84},{x:.205,y:.86},{x:.22,y:.9},
  {x:.515,y:.915},{x:.55,y:.93},{x:.58,y:.945},{x:.52,y:.95}]) {
  assert.equal(isSafeFoot(foot),false,JSON.stringify(foot));
  const expected=nearestSafeFoot(foot);
  assert.ok(isSafeFoot(expected));
  assert.ok(distance(expected,foot)>1);
  for(const origin of [.86,.9,.95]) {
   const landed=landingPosition(actor(foot,origin),origin);
   assert.ok(distance(sole(landed,origin),expected)<1e-7);
   const saved=actor(sole(landed,origin));
   assert.ok(distance(sole(landingPosition(JSON.parse(JSON.stringify(saved)))),expected)<1e-7);
   const oldSaved=JSON.parse(JSON.stringify(actor(foot)));
   assert.ok(distance(sole(landingPosition(oldSaved)),expected)<1e-7);
  }
 }
});

test('sofa, coffee table, boxes, tyre and stairs are not landing areas',()=>{
 for(const p of [{x:.54,y:.74},{x:.38,y:.84},{x:.12,y:.74},
  {x:.68,y:.92},{x:.79,y:.76},{x:.745,y:.705},{x:.72,y:.65}]) {
  assert.equal(isSafeFoot(p),false,JSON.stringify(p));
  const landed=sole(landingPosition(actor(p)));
  assert.ok(isSafeFoot(landed));
  assert.ok(distance(landed,p)>1);
 }
});

test('every drop projects onto the nearest exposed floor in scene pixel distance',()=>{
 for(let x=0;x<=20;x++)for(let y=0;y<=20;y++) {
  const p={x:x/20,y:y/20},q=nearestSafeFoot(p);
  assert.ok(isSafeFoot(q));
  assert.ok(distance(nearestSafeFoot(q),q)<1e-7);
  for(const zone of safeGround)for(let i=0;i<zone.length;i++)for(let k=0;k<=10;k++) {
   const a=zone[i],b=zone[(i+1)%zone.length],t=k/10;
   assert.ok(distance(p,q)<=distance(p,{x:a.x+(b.x-a.x)*t,y:a.y+(b.y-a.y)*t})+1e-7);
  }
 }
});

test('calibrated soles land correctly and restored positions remain stable',()=>{
 for(const origin of [.86,.9,.95])for(const foot of [{x:.1,y:.2},{x:.54,y:.74},{x:.79,y:.705},{x:.88,y:.9}]) {
  const landed=landingPosition(actor(foot,origin),origin);
  const expected=nearestSafeFoot(foot);
  assert.ok(distance(sole(landed,origin),expected)<1e-7);
  const saved={...landed,y:(sole(landed,origin).y-.9)/characterFrame.height};
  const restored=landingPosition(JSON.parse(JSON.stringify(saved)));
  assert.ok(distance(sole(restored),expected)<1e-7);
 }
});
