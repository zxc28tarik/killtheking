import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
const html=fs.readFileSync(new URL('../index.html',import.meta.url),'utf8');
const code=[...html.matchAll(/<script\b[^>]*>([\s\S]*?)<\/script>/gi)].map(m=>m[1]).find(s=>s.includes('root.ArenaCharacterMotion=api'));
const ctx=vm.createContext({});vm.runInContext(code,ctx);const M=ctx.ArenaCharacterMotion;
const at=p=>M.musketReloadPose((1-p)*15,15);
test('YT07 reload pose follows existing stages',()=>{
 assert.equal(at(0).stage,1);assert.equal(at(.2).rodZ,-.88);assert.equal(at(.5).stage,2);
 assert.ok(at(.58).rodZ< -1.2);assert.equal(at(.85).stage,3);assert.equal(at(.9).rodZ,-.88);
 assert.ok(at(.95).hammer<0);assert.equal(at(1).pitch,0);assert.equal(at(1).hammer,-.45);
 for(let i=0;i<=1000;i++){
  const pose=at(i/1000);assert.ok(Object.values(pose).every(Number.isFinite));
  assert.ok(pose.rodZ>=-1.38-1e-10&&pose.rodZ<=-.88&&pose.pitch>=-.48&&pose.pitch<=0);
 }
});
test('YT07 TPS actual draw and strike take precedence',()=>{
 const bow=(drawCharge,strike=0)=>M.update(M.createState(),0,{role:'archer',drawCharge,strike,travel:0});
 assert.ok(bow(1).rightArm<bow(0).rightArm);assert.equal(bow(1,.12).rightArm,bow(0,.12).rightArm);
 assert.match(html,/drawCharge: player.classIdx===2&&player.isDrawingBow/);
 assert.match(html,/rangedWindup:0,\s*strike:s.attackPose,windup:0/);
 assert.equal(html,fs.readFileSync(new URL('../playables/KillTheKing_AK30_Amblemler_Korundu_Tam_Ekran_Arka_Plan.html',import.meta.url),'utf8'));
});
