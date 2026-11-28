import test from 'node:test';import assert from 'node:assert/strict';import {readFileSync} from 'node:fs';
const h=readFileSync(new URL('../index.html',import.meta.url),'utf8');
test('KISS-C06-C10 presentation and safe return contracts',()=>{
 for(const marker of ["id=\"kiss-army-legend\"","id=\"kiss-army-tab-intel\"","id=\"kiss-army-intel-view\"","id=\"ktk-kiss-c06-c10\"","g.rect(pos.x-5,pos.y-5,10,10)","const fireNames={free:'Serbest atış'","kissArmyDiagnostics.hidden=!document.body.classList.contains","function finishArmyTacticalReturn()","function failArmyTacticalReturn()","if(armyTacticalOpen&&kissArmyReturning)finishArmyTacticalReturn()","kissArmyBlockedKeys.delete(e.code)","mount.append(kissArmyOrders,kissArmyIntel)"])assert.ok(h.includes(marker),marker);
 assert.equal(h,readFileSync(new URL('../playables/KillTheKing_AK30_Amblemler_Korundu_Tam_Ekran_Arka_Plan.html',import.meta.url),'utf8'));
});
