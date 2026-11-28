import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
const html=readFileSync(new URL('../index.html',import.meta.url),'utf8');
function part(a,b){const i=html.indexOf(a),j=html.indexOf(b,i);assert.ok(i>=0&&j>i,a);return html.slice(i,j);}
test('YT02 actual friendly feedback is not an enemy hit, damage, or score',()=>{
 const calls=[];runInNewContext(part('function showFriendlyLaneBlocked(){','        function addScorePopup')+'\nshowFriendlyLaneBlocked();',{addScorePopup:(...a)=>calls.push(a)});
 assert.deepEqual(calls,[['DOST ATEŞ HATTINDA','text-sky-300']]);
 const musket=part('const impact=nearestMusketImpact(cls.range,origin,dir);','clearTimeout(pendingMusketReload);');
 assert.match(musket,/kind==='friendly'\)\{\s*showFriendlyLaneBlocked\(\);\s*\}/);
 const arrow=part("else if(impact.type==='army-friendly')","else if(impact.type==='army')");
 assert.match(arrow,/showFriendlyLaneBlocked\(\);\s*releaseArrow\(arr.mesh\);/);
 assert.doesNotMatch(arrow,/triggerHitmarker|damageBot|playerHitArmySoldier/);
});
test('YT02 team shield bash never pushes an ally, enemy path stays intact',()=>{
 const fn=part('function performQuickAbilityOrMelee()','        function performPrimaryAttack()');
 const calls=[];class V{applyAxisAngle(){return this;}constructor(){this.x=1;this.z=0;}}
 const c={isGameActive:true,player:{classIdx:0,abilityCooldown:0,vel:{}},sfx:{playMetalClang(){},playMeleeSwing(){}},THREE:{Vector3:V},registerWeaponSwing(){},meadowBattleMode:false,bots:[{team:'blue',mesh:{position:{}}},{team:'red',mesh:{position:{}}}],shieldBashPoint:()=>true,ArenaTeams:{PLAYER_TEAM:'blue',canDamage:(m,a,b)=>a!==b},arenaMode:'tdm',botTeam:b=>b.team,showFriendlyLaneBlocked:()=>calls.push('friendly'),damageBot:b=>calls.push('damage:'+b.team),applyBotWorldKnockback:b=>calls.push('push:'+b.team),updateHUD(){}};
 runInNewContext(fn+'\nperformQuickAbilityOrMelee();',c);
 assert.deepEqual(calls,['friendly','damage:red','push:red']);
});
test('YT02 old-life army hit batch stops after respawn and sync',()=>{
 const batch=part('for(const hit of ArenaArmyBattle.drainPlayerHits(meadowBattleState)){','                meadowBattleVisual.update');
 assert.match(batch,/respawnPlayerAt\([\s\S]*?ArenaArmyBattle\.setPlayerPosition\([\s\S]*?ArenaArmyBattle\.setPlayerHealth\(meadowBattleState,player.hp\);[\s\S]*?updateHUD\(\);\s*break;/);
 assert.equal(html,readFileSync(new URL('../playables/KillTheKing_AK30_Amblemler_Korundu_Tam_Ekran_Arka_Plan.html',import.meta.url),'utf8'));
});
