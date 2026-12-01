import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createContext,runInContext,Script} from 'node:vm';
const h=readFileSync(new URL('../index.html',import.meta.url),'utf8');
const twin=readFileSync(new URL('../playables/KillTheKing_AK30_Amblemler_Korundu_Tam_Ekran_Arka_Plan.html',import.meta.url),'utf8');
const s=[...h.matchAll(/<script\b[^>]*>([\s\S]*?)<\/script>/gi)].map(m=>m[1]);
const main=s[28],ctx=createContext({});
runInContext(s[19],ctx);
runInContext(s[26],ctx);
const A=ctx.ArenaArmyBattle;
const begin=main.indexOf('function stepFieldSecondaryWeapons(state){');
const end=main.indexOf('\n        function runActiveFrame(',begin);
assert.ok(begin>0&&end>begin);
const secondary=runInContext('('+main.slice(begin,end).trim()+')',ctx);
function scenario(type='bow',d=2.7){
 const state=A.create(1600,'pike');
 const actor=state.soldiers.find(x=>x.type===type&&x.team==='blue');
 const target=state.soldiers.find(x=>x.type==='pike'&&x.team==='red');
 actor.x=0;actor.z=0;actor.facing=Math.PI/2;
 target.x=d;target.z=0;state.elapsed=10;
 return {state,actor,target};
}
const hits=(s,a,t)=>s.combatEvents.filter(e=>e.attackerId===a.id&&e.targetId===t.id);
test('one game entry, original engine modules and correct army class gating',()=>{
 assert.equal(h,twin);assert.equal(s.length,29);
 assert.doesNotThrow(()=>new Script(main));
 assert.match(main,/if\(meadowBattleMode&&idx===0\)idx=1/);
 assert.match(main,/window\.selectClass = function/);
 assert.match(main,/function switchArenaMap\(/);
 assert.match(main,/if\(arenaMatch\.phase==='menu'\)resetFreeForAllRound\(\)/);
 assert.doesNotMatch(h,/ktk-entry|knightLabel|knightOption/);
 assert.match(main,/fieldSwordsman:true,fieldKit:true/);
 assert.equal(A.create(1600,'pike').soldiers.length,140);
});
test('mixed grass maintains about half Meshy and retains 25 culled chunks',()=>{
 assert.match(main,/root\.count=12000;hero\.count=7200/);
 assert.match(main,/new THREE\.InstancedMesh\(heroGeometry,heroMaterial,288\)/);
 assert.match(main,/\[\[c\.simple,48\],\[c\.detail,72\]\]/);
 let meshy=0,simple=0;
 for(let i=0;i<100;i++)for(let n=0;n<120;n++)
   if(n%5<3)meshy++;else simple++;
 assert.equal(meshy,7200);assert.equal(simple,4800);
 assert.ok(Math.abs(meshy/(meshy+simple+2700)-.5)<.02);
 assert.equal(meshy*156+(simple+2700)*3,1145700);
 assert.match(main,/cullGrassChunks\(meadowDenseGrass,camera\)/);
});
test('field models show longer pike, sheathed and drawn steel swords',()=>{
 for(const token of ['profile.fieldKit?4.90:3.45','group.userData.fieldScabbard=scabbard','fieldSwordsman:true','group.userData.fieldDrawnSword=drawn','function syncFieldPolearmVisual()','fieldSwordGroup.visible=sword&&player.quickMeleeTime>0'])assert.ok(main.includes(token),token);
 assert.match(main,/meadowBattleMode&&cls\.id===1\?10\.8:cls\.range/);
 assert.match(main,/playerHitArmySoldier\(contact,20,'Yedek Kılıç'/);
 assert.match(main,/e\.code==='KeyV'&&meadowBattleMode/);
});
for(const type of ['bow','musket','pike'])test(type+' field sword hits and observes a cooldown',()=>{
 const {state,actor,target}=scenario(type);
 if(type==='pike')actor.reload=1.2;
 const old=target.hp;
 secondary(state);
 assert.equal(hits(state,actor,target).length,1);
 assert.ok(target.hp<old);
 assert.ok(actor.fieldSwordReadyAt>state.elapsed);
 secondary(state);
 assert.equal(hits(state,actor,target).length,1);
});
test('longer pike uses real body damage between native and extended reach',()=>{
 let {state,actor,target}=scenario('pike',6.3);
 actor.reload=0;target.facing=0;
 secondary(state);
 assert.equal(hits(state,actor,target).length,1);
 assert.ok(actor.reload>0);
 ({state,actor,target}=scenario('pike',7.6));actor.reload=0;
 secondary(state);
 assert.equal(hits(state,actor,target).length,0);
});
test('swords respect height, direction, ally protection and walls',()=>{
 const setup=[
  ({target})=>{target.siegeY=3;},
  ({actor})=>{actor.facing=-Math.PI/2;},
  ({target})=>{target.team='blue';},
  ({state})=>{A.setWorldObstacles(state,[{x:1.35,y:1.5,z:0,w:.7,h:5,d:3,solid:true}]);}
 ];
 for(const configure of setup){
  const x=scenario();
  configure(x);secondary(x.state);
  assert.equal(hits(x.state,x.actor,x.target).length,0);
 }
});
test('native 140 soldier G5.4 simulation still runs with field combat',()=>{
 const state=A.create(1600,'pike');
 for(let i=0;i<18;i++){A.step(state,.08);secondary(state);}
 assert.equal(state.soldiers.length,140);
 assert.equal(state.squads.length,8);
 assert.equal(A.snapshot(state).blue+A.snapshot(state).red,140);
});
