import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const h=readFileSync(new URL('../index.html',import.meta.url),'utf8');
test('MENU-DELETE02 selection screen and code are entirely absent',()=>{
 for(const token of ['ktk-entry','bindKtkEntry','menu-overlay','focus-menu','ktk-engine-menu-bindings','ktk-ui32-controller','data-focus-map','data-approved-class','data-arena-map','native-siege-start','returnToMainMenu','id="play-btn"','name="map"','name="role"','name="duration"'])assert.equal(h.includes(token),false,token);
 assert.match(h,/id="game-canvas"/);
});
test('MENU-DELETE02 canvas starts and resumes the shared engine without startup selection',()=>{
 assert.match(h,/canvas\.addEventListener\('click',\(\)=>\{/);
 assert.match(h,/if\(arenaMatch\.phase==='menu'\)resetFreeForAllRound\(\)/);
 assert.match(h,/document\.getElementById\('match-replay-btn'\)\.addEventListener/);
 assert.match(h,/const hidden=false;/);
 assert.match(h,/window\.onload = function\(\) \{\s*animate\(\);/);
 assert.match(h,/function switchArenaMap\(/);
 assert.match(h,/window\.selectClass = function/);
 assert.match(h,/function resetFreeForAllRound\(/);
 assert.equal(h,readFileSync(new URL('../playables/KillTheKing_AK30_Amblemler_Korundu_Tam_Ekran_Arka_Plan.html',import.meta.url),'utf8'));
});
