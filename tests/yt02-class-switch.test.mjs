import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
const html=readFileSync(new URL('../index.html',import.meta.url),'utf8');
const start=html.indexOf('        window.selectClass = function(idx) {'),end=html.indexOf('        // FIT03a:',start);
assert.ok(start>=0&&end>start);
function fixture(){
 const nodes=new Map(),node=id=>{if(!nodes.has(id))nodes.set(id,{style:{},classList:{toggle(){},add(){}}});return nodes.get(id);};
 const player={classIdx:0,hp:65,maxHp:130,attackCooldown:.34,shieldParryCooldown:1.15,lastBowShotAt:8,lastMusketShotAt:5,abilityCooldown:2,quickMeleeTime:.5,isShielding:true,shieldParryTime:.2};
 const ctx={window:{},document:{getElementById:node},player,CLASSES:[130,110,100,100].map(maxHp=>({maxHp})),isGameActive:true,meadowBattleMode:false,arenaMatch:{phase:'playing'},arenaClock:10,activeWeaponSwing:{},ArenaCharacterMotion:{createState:()=>({})},ArenaWeaponBalance:{ready:(last,now)=>now-last>=15,SHOT_INTERVAL:{musket:15}},viewmodels:Array.from({length:4},()=>({})),playerClassModels:Array.from({length:4},()=>({})),fieldPlayerClassModels:Array.from({length:4},()=>({})),invalidateIdleScene(){},updateHUD(){},syncArenaMapControls(){},syncFieldPolearmVisual(){}};
 runInNewContext(html.slice(start,end),ctx);return ctx;
}
test('YT02A actual live class handler preserves outstanding attack and parry timers, shot stamps and health ratio',()=>{
 const c=fixture(),p=c.player;
 for(const id of [1,2,3,0,0,1,0]){
  c.window.selectClass(id);
  assert.equal(p.classIdx,id);assert.equal(p.hp/p.maxHp,.5);
  assert.equal(p.attackCooldown,.34);assert.equal(p.shieldParryCooldown,1.15);
  assert.equal(p.lastBowShotAt,8);assert.equal(p.lastMusketShotAt,5);
  assert.equal(p.abilityCooldown,2);assert.equal(p.quickMeleeTime,.5);
  assert.equal(p.isShielding,false);assert.equal(p.shieldParryTime,0);
  assert.equal(c.viewmodels[id].visible,true);
  assert.equal(c.playerClassModels[id].visible,true);
  assert.equal(c.fieldPlayerClassModels[id].visible,false);
  if(id===3){assert.equal(p.ammo,0);assert.equal(p.reloadTimer,10);}
 }
 p.attackCooldown=0;p.shieldParryCooldown=0;c.window.selectClass(1);
 assert.equal(p.attackCooldown,0);assert.equal(p.shieldParryCooldown,0);
});
test('YT02A army class lock and new-round timer reset remain intact',()=>{
 const c=fixture();c.meadowBattleMode=true;c.window.selectClass(2);
 assert.equal(c.player.classIdx,0);assert.equal(c.player.attackCooldown,.34);
 const a=html.indexOf('function resetPlayerRoundState()'),b=html.indexOf('function resetFreeForAllRound()',a);
 assert.match(html.slice(a,b),/attackCooldown:0/);assert.match(html.slice(a,b),/shieldParryCooldown:0/);
 assert.equal(html,readFileSync(new URL('../playables/KillTheKing_AK30_Amblemler_Korundu_Tam_Ekran_Arka_Plan.html',import.meta.url),'utf8'));
});
