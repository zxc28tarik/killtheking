import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
const html=readFileSync(new URL('../index.html',import.meta.url),'utf8');
const a=html.indexOf('         function siegeDepthSnapshot('),b=html.indexOf('         function kissSiegeVehicleStates(',a);
const ctx={};runInNewContext(html.slice(a,b),ctx);
test('YT05 depth evidence preserves original capture strip, excludes dead and player, and exposes rear occupation',()=>{
 const unit=(team,x,z,hp=100,alive=true)=>({team,x,z,hp,alive});
 const soldiers=[unit('blue',0,-30),unit('blue',0,10),unit('red',0,60),unit('red',0,100),unit('red',40,100),unit('blue',0,190),unit('blue',28,10),unit('blue',0,5,0),unit('red',0,5,100,false)];
 const st={towerCrossed:1,captureHeld:7};
 const snap=ctx.siegeDepthSnapshot(soldiers,st,false);
 assert.equal(snap.capture.blue,2);assert.equal(snap.capture.red,2);assert.equal(snap.capture.beyondRear.blue,1);
 assert.equal(snap.sectors.rear.red,2);assert.equal(snap.sectors.approach.blue,1);
 assert.equal(snap.access,false);assert.equal(snap.playerCounts,false);assert.equal(snap.holdRequired,15);
 st.towerCrossed=2;assert.equal(ctx.siegeDepthSnapshot(soldiers,st,false).access,true);
 assert.equal(ctx.siegeDepthSnapshot(soldiers,{towerCrossed:0},true).access,true);
 assert.match(html,/u.team==='blue'&&Math.abs\(u.x\)<28&&u.z>4/);
 assert.match(html,/if\(\(nativeSiegeGateOpen\|\|st.towerCrossed>=2\)&&\s*attackers>0&&attackers>defenders\)/);
 assert.match(html,/if\(st.captureTime>=15&&!st.win\)/);
});
test('YT05 existing mission text reports actual soldier dominance and hold progress',()=>{
 const st={win:false,captureHeld:3.5,towerCrossed:2,gateHp:400};
 assert.equal(ctx.kissSiegeMission(st,5,3,false),'Asker üstünlüğünü koru · 5 / 3 · 3.5/15 sn');
 st.captureHeld=0;assert.equal(ctx.kissSiegeMission(st,2,3,true),'Avluda asker üstünlüğü · 2 mavi / 3 kırmızı');
 assert.match(html,/result\.siegeDepth=siegeDepthSnapshot/);
 assert.equal(html,readFileSync(new URL('../playables/KillTheKing_AK30_Amblemler_Korundu_Tam_Ekran_Arka_Plan.html',import.meta.url),'utf8'));
});
