import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
const html=fs.readFileSync(new URL('../index.html',import.meta.url),'utf8');
const playable=fs.readFileSync(new URL('../playables/KillTheKing_AK30_Amblemler_Korundu_Tam_Ekran_Arka_Plan.html',import.meta.url),'utf8');
const script=[...html.matchAll(/<script\b[^>]*>([\s\S]*?)<\/script>/gi)].map(m=>m[1]).find(s=>s.includes('root.ArenaArmyBattle=api'));
assert.ok(script);
const balance=[...html.matchAll(/<script\b[^>]*>([\s\S]*?)<\/script>/gi)].map(m=>m[1]).find(s=>s.includes('root.ArenaWeaponBalance=api'));
assert.ok(balance);
const ctx=vm.createContext({});vm.runInContext(balance,ctx);vm.runInContext(script,ctx);
const A=ctx.ArenaArmyBattle;
test('YT06 command labels distinguish arrival, active intent and loss',()=>{
 assert.equal(A.describeCommandStatus({alive:10,order:'charge',commandStatus:'complete'}),'Emir etkin · Diziliş hazır');
 assert.equal(A.describeCommandStatus({alive:10,order:'position',commandStatus:'complete'}),'Hedefe ulaştı · Diziliş hazır');
 assert.equal(A.describeCommandStatus({alive:0,order:'charge',commandStatus:'complete'}),'Birlik kalmadı');
});
test('YT06 rejection describes real guards without mutation',()=>{
 const squad={alive:10,playerControlled:true,order:'position',routeGoal:{x:1,z:1},waypoints:[]};
 const state={squads:[squad],worldObstacles:[{minX:20,maxX:30,minZ:20,maxZ:30}]};
 const before=JSON.stringify(state);
 assert.match(A.describeMapRejection(state,0,'destination',25,25),/engel/);
 assert.match(A.describeMapRejection(state,0,'destination',A.BOUNDS+1,0),/dışında/);
 assert.match(A.describeMapRejection(state,0,'waypoint',1,1),/yakın/);
 assert.match(A.describeMapRejection(state,0,'facing',0,0),/merkezinden/);
 assert.match(A.describeMapRejection(state,0,'destination',100,100),/rota/);
 assert.equal(JSON.stringify(state),before);
 squad.waypoints=Array.from({length:8},(_,i)=>({x:i*5,z:0}));
 assert.match(A.describeMapRejection(state,0,'waypoint',100,100),/8/);
 squad.alive=0;assert.match(A.describeMapRejection(state,0,'destination',100,100),/Birlik kalmadı/);
});
test('YT06 map progress, class labels and canonical playable',()=>{
 assert.equal(html,playable);
 assert.match(html,/id="yt06-map-progress"/);
 assert.match(html,/Savaş devam ediyor/);
 assert.match(html,/ArenaArmyBattle\.describeMapRejection\(meadowBattleState,id,armyMapAction,pos\.x,pos\.z\)/);
 assert.match(html,/labelBoxes\.some/);
});

test('YT06 personal authority is the designated squad, not leased siege control',()=>{
 for(const type of ['musket','pike','bow','sword']){
  const s=A.create(1600,type,'blue'),own=s.squads[s.playerSquadId],other=s.squads.find(q=>q.team==='blue'&&q.id!==own.id);
  assert.equal(own.type,type);assert.equal(A.commandScope(s,own),'personal');
  assert.ok(A.personalCommandAvailable(s));
  other.playerControlled=true;other.siegeEquipmentRole='ram';
  assert.equal(A.commandScope(s,other),'siege');
  own.alive=0;
  assert.equal(A.personalCommandAvailable(s),false);
  assert.equal(A.commandScope(s,own),'personal');
  assert.equal(s.squads[s.playerSquadId],own);
 }
});
test('YT06 preserves access to map after loss and prevents personal hotkey mutations',()=>{
 assert.match(html,/function canUsePersonalCommands\(report=false\)/);
 assert.equal((html.match(/if\(!canUsePersonalCommands\(true\)\)return false;/g)||[]).length,6);
 assert.match(html,/!available&&b\.dataset\.armyOrder!=='position'/);
 assert.match(html,/q\.id===meadowBattleState\.playerSquadId/);
 assert.match(html,/Moral %'\+own\.morale\+' · Birlik düzeni %'\+own\.cohesion/);
});
