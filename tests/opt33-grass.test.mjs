import test from 'node:test';
import assert from 'node:assert/strict';
import {grassDrawSelection,grassPackPrefix} from '../qa/opt33_grass_helpers.mjs';
test('OPT33 selects stable grass slots, exact matrices/colors, leaves sources untouched',()=>{
 const n=12,a=new Float32Array(n*16),color=new Float32Array(n*3);
 for(let i=0;i<n;i++){const k=i*16;if(i%5){a[k]=1;a[k+5]=.4;a[k+10]=.8;}a[k+12]=i;a[k+15]=1;color[i*3]=i/12;}
 const old=a.slice(),oldColor=color.slice(),r=grassDrawSelection(a,n,3,[true,false,true,true]);
 assert.deepEqual(r.slots,[1,2,6,7,8,9,11]);assert.equal(r.blocked,3);assert.equal(r.outside,2);
 const m=new Float32Array(a.length),c=new Float32Array(color.length);
 grassPackPrefix(a,m,r.slots,16);grassPackPrefix(color,c,r.slots,3);
 for(let i=0;i<r.slots.length;i++){assert.deepEqual(m.slice(i*16,i*16+16),a.slice(r.slots[i]*16,r.slots[i]*16+16));assert.deepEqual(c.slice(i*3,i*3+3),color.slice(r.slots[i]*3,r.slots[i]*3+3));}
 assert.deepEqual(a,old);assert.deepEqual(color,oldColor);
});
test('OPT33 invalid affine or nonfinite collapsed matrices fail open for visible tile',()=>{
 const a=new Float32Array(32);a[15]=1;a[12]=NaN;a[31]=1;a[19]=1;
 assert.deepEqual(grassDrawSelection(a,2,2,[true]).slots,[0,1]);
});
