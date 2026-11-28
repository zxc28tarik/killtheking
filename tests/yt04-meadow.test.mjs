import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
import {flankCover,fieldRegion,measureField} from '../qa/yt04_meadow_model.mjs';
const html=readFileSync(new URL('../index.html',import.meta.url),'utf8');
const scripts=[...html.matchAll(/<script\b[^>]*>([\s\S]*?)<\/script>/gi)].map(m=>m[1]),ctx={};
for(const n of ['ArenaWeaponBalance','ArenaMeadowLayout','ArenaArmyBattle'])runInNewContext(scripts.find(s=>s.includes('root.'+n+'=api;')),ctx);
test('YT04 cover experiment is symmetric, off deployment and uses genuine solid obstacle route',()=>{
 const b=flankCover(),A=ctx.ArenaArmyBattle,l=ctx.ArenaMeadowLayout.spec(),state=A.create(1600,'pike');
 assert.equal(b.length,4);assert.equal(l.areaMultiplier,300);assert.equal(state.soldiers.length,140);
 for(const x of b){assert.ok(x.solid&&x.h===1.8);assert.ok(b.some(y=>y.x===-x.x&&y.z===x.z));assert.ok(b.some(y=>y.x===x.x&&y.z===-x.z));assert.ok(state.soldiers.every(u=>Math.abs(u.x-x.x)>x.w/2+1||Math.abs(u.z-x.z)>x.d/2+1));}
 A.setWorldObstacles(state,l.boxes.concat(b));assert.equal(state.worldObstacles.length,l.boxes.filter(x=>x.solid).length+4);
 assert.equal(fieldRegion(-150,0,'blue'),'rear');assert.equal(fieldRegion(150,0,'red'),'rear');assert.equal(fieldRegion(0,130,'blue'),'flank');assert.equal(fieldRegion(0,0,'blue'),'center');
 const snap=measureField(state);assert.equal(Object.values(snap.units.blue).reduce((a,b)=>a+b,0),70);assert.equal(Object.values(snap.units.red).reduce((a,b)=>a+b,0),70);
});
test('YT04 production preserves fixed seed, map scale, duration options and communicates actual outcome',()=>{
 assert.match(html,/MEYDAN SAVAŞI • 140 ASKER • '\+\(result\.battleReason==='elimination'\?'ORDUNUN TÜKENMESİ':'SÜRE SONU · KALAN ASKER SAYISI'/);
 assert.match(html,/id="fm-meadow-duration-note"/);assert.match(html,/Dış koruluklar dekoratif/);
 assert.match(html,/ArenaArmyBattle\.create\(1600,armyTypeByClass\[player\.classIdx\]\)/);
 for(const n of [120,240,480])assert.ok(html.includes('data-focus-duration="'+n+'"'));
 assert.equal(html,readFileSync(new URL('../playables/KillTheKing_AK30_Amblemler_Korundu_Tam_Ekran_Arka_Plan.html',import.meta.url),'utf8'));
});
