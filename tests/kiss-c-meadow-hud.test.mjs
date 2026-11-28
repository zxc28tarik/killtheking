import test from 'node:test';import assert from 'node:assert/strict';import {readFileSync} from 'node:fs';
const h=readFileSync(new URL('../index.html',import.meta.url),'utf8');
test('KISS-C1-5 keeps one shared command implementation and all original controls',()=>{
 for(const name of ['follow','hold','advance','charge','retreat','flank','skirmish','position'])assert.ok(h.includes('data-army-order="'+name+'"'));
 for(const name of ['line','column','square','wedge','loose','shield'])assert.ok(h.includes('data-army-formation="'+name+'"'));
 for(const name of ['free','volley','hold'])assert.ok(h.includes('data-army-fire="'+name+'"'));
 for(const name of ['destination','waypoint','facing','enemy'])assert.ok(h.includes('data-army-map-action="'+name+'"'));
 for(const id of ['army-map-clear-waypoints','army-map-clear-facing','army-frontage-minus','army-frontage-plus','kiss-army-tabs','kiss-army-intel','kiss-map-advanced','kiss-map-formation'])assert.ok(h.includes('id="'+id+'"'));
 assert.ok(h.includes("if(nativeSiegeMode)KTKNativeSiegeHud.flip();else openMeadowCommandMenu()"));
 assert.ok(h.includes("mount.append(kissArmyOrders,kissArmyIntel)"));
 assert.ok(h.includes("if(!showIntel)return;"));
 assert.ok(h.includes("if(armyTacticalOpen&&kissArmyView==='map')drawArmyTacticalMap()"));
 assert.equal(h,readFileSync(new URL('../playables/KillTheKing_AK30_Amblemler_Korundu_Tam_Ekran_Arka_Plan.html',import.meta.url),'utf8'));
});
