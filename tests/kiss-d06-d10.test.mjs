import test from 'node:test';import assert from 'node:assert/strict';import {readFileSync} from 'node:fs';
const h=readFileSync(new URL('../index.html',import.meta.url),'utf8');
test('KISS-D06–D10 vehicle/map/event presentation',()=>{
 for(const marker of ["id=\"kiss-siege-vehicles\"","id=\"kiss-siege-map-key\"","function kissSiegeVehicleStates","function syncKissSiegePresentation","function drawKissSiegeMap","hud.progress.value=st.win?15:st.captureHeld","st.kissHudEventUntil=meadowBattleState.elapsed+4","const zoomValues=siege?[80,160,312]:[240,420,785]","MAVİ · SALDIRI BİRLİĞİN","g.strokeRect(a.x,a.y,b.x-a.x,b.y-a.y)"])assert.ok(h.includes(marker),marker);
 assert.equal(h,readFileSync(new URL('../playables/KillTheKing_AK30_Amblemler_Korundu_Tam_Ekran_Arka_Plan.html',import.meta.url),'utf8'));
});
