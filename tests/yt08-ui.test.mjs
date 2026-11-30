import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
const h=fs.readFileSync(new URL('../index.html',import.meta.url),'utf8');
const script=[...h.matchAll(/<script\b[^>]*>([\s\S]*?)<\/script>/gi)].map(m=>m[1]).find(s=>s.includes('root.ArenaMatch=api'));
const ctx=vm.createContext({});vm.runInContext(script,ctx);const A=ctx.ArenaMatch;
test('New entry has one menu, three map and four role values, and real summary wiring',()=>{
 assert.equal((h.match(/id="ktk-entry"/g)||[]).length,1);
 assert.deepEqual([...h.matchAll(/name="map" value="([^"]+)"/g)].map(m=>m[1]),['arena','meadow','siege']);
 assert.deepEqual([...h.matchAll(/name="role" value="([^"]+)"/g)].map(m=>m[1]),['0','1','2','3']);
 assert.match(h,/id="ktk-entry-summary"/);
 assert.match(h,/ArenaMatch\.configure\(arenaMatch,q\.duration\)/);
 assert.match(h,/selectClass\(q\.role\)/);
 assert.match(h,/switchArenaMap\(q\.map==='meadow'\?'meadow':'castle'\)/);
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
