import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
const h=fs.readFileSync(new URL('../index.html',import.meta.url),'utf8');
const script=[...h.matchAll(/<script\b[^>]*>([\s\S]*?)<\/script>/gi)].map(m=>m[1]).find(s=>s.includes('root.ArenaMatch=api'));
const ctx=vm.createContext({});vm.runInContext(script,ctx);const A=ctx.ArenaMatch;
test('MENU-DELETE02 has no entry screen and preserves the direct game engine start',()=>{
 assert.equal((h.match(/id="ktk-entry"/g)||[]).length,0);
 assert.equal((h.match(/name="map" value=/g)||[]).length,0);
 assert.equal((h.match(/name="role" value=/g)||[]).length,0);
 assert.doesNotMatch(h,/id="ktk-entry-summary"|bindKtkEntry/);
 assert.match(h,/if\(arenaMatch\.phase==='menu'\)resetFreeForAllRound\(\)/);
 assert.match(h,/window\.selectClass = function/);
 assert.match(h,/function switchArenaMap\(/);
 assert.match(h,/id="match-replay-btn"/);
});
test('YT08 result communication follows existing mode and outcome',()=>{
 assert.match(A.describeOutcome('arena','ffa',{}),/daha az ölüm/);
 assert.match(A.describeOutcome('arena','tdm',{}),/toplam/);
 assert.match(A.describeOutcome('meadow','ffa',{battleReason:'time-limit'}),/kalan asker/);
 assert.match(A.describeOutcome('meadow','ffa',{battleReason:'elimination'}),/tükendiği/);
 assert.match(A.describeOutcome('siege','ffa',{battleReason:'castle-capture'}),/15 saniye/);
 assert.match(A.describeOutcome('siege','ffa',{battleReason:'time-limit'}),/Savunma kazandı/);
});
test('MENU-DELETE01 removes startup UI while keeping real match result nodes',()=>{
 for(const token of ['menu-overlay','focus-menu','ktk-engine-menu-bindings','data-focus-map','data-approved-class','yt08-practice','ktk-ui32-controller','yt08-match-lock'])assert.equal(h.includes(token),false,token);
 assert.match(h,/id="yt08-result-contribution"/);
 assert.equal(h,fs.readFileSync(new URL('../playables/KillTheKing_AK30_Amblemler_Korundu_Tam_Ekran_Arka_Plan.html',import.meta.url),'utf8'));
});
