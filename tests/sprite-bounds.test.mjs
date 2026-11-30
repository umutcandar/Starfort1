import test from "node:test";
import assert from "node:assert/strict";
import {alphaBounds} from "../sprite-bounds.mjs";
test("transparent border is removed without clipping opaque character",()=>{
  const w=20,h=30,d=new Uint8Array(w*h*4);
  for(let y=8;y<=21;y++)for(let x=7;x<=12;x++)d[(y*w+x)*4+3]=255;
  d[3]=3;
  assert.deepEqual(alphaBounds(d,w,h),{x:5,y:6,w:10,h:18});
});
test("empty and fully opaque textures are safe",()=>{
  const d=new Uint8Array(4*5*4);
  assert.equal(alphaBounds(d,4,5),null);
  d.fill(255);
  assert.deepEqual(alphaBounds(d,4,5),{x:0,y:0,w:4,h:5});
});
