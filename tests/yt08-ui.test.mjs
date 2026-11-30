import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
const h=fs.readFileSync(new URL('../index.html',import.meta.url),'utf8');
const script=[...h.matchAll(/<script\b[^>]*>([\s\S]*?)<\/script>/gi)].map(m=>m[1]).find(s=>s.includes('root.ArenaMatch=api'));
const ctx=vm.createContext({});vm.runInContext(script,ctx);const A=ctx.ArenaMatch;
test('YT08 authoritative summary of all map, class, mode and duration inputs',()=>{
 for(const map of ['arena','meadow','siege'])for(const mode of ['ffa','tdm'])for(let cls=0;cls<4;cls++)for(const sec of [120,240,480]){
  const desc=A.describeSelection(map,mode,cls,sec);
  assert.ok(desc.endsWith(sec/60+' dk'));assert.ok(desc.includes(['Kılıçlı','Mızraklı','Okçu','Tüfekçi'][cls]));
  if(map==='arena')assert.ok(desc.includes(mode==='tdm'?'4v3':'7 savaşçı'));
  else{assert.ok(desc.includes('70 / 70'));assert.doesNotMatch(desc,/4v3|Herkes tek/);}
 }
});
test('YT08 result communication follows existing mode and outcome',()=>{
 assert.match(A.describeOutcome('arena','ffa',{}),/daha az ölüm/);
 assert.match(A.describeOutcome('arena','tdm',{}),/toplam/);
 assert.match(A.describeOutcome('meadow','ffa',{battleReason:'time-limit'}),/kalan asker/);
 assert.match(A.describeOutcome('meadow','ffa',{battleReason:'elimination'}),/tükendiği/);
 assert.match(A.describeOutcome('siege','ffa',{battleReason:'castle-capture'}),/15 saniye/);
 assert.match(A.describeOutcome('siege','ffa',{battleReason:'time-limit'}),/Savunma kazandı/);
});
test('YT08 single visible menu, native button and real state remain wired',()=>{
 assert.match(h,/function mapChoice\(\)\{return nativeSiegeMode\?'siege':meadowBattleMode\?'meadow':'arena';\}/);
 assert.match(h,/ArenaMatch\.describeSelection\(chosen,arenaMode,player\.classIdx,arenaMatch\.durationSeconds\)/);
 assert.match(h,/appendChild\(nativePlay\)/);
 assert.match(h,/id="ktk-engine-menu-bindings" hidden inert aria-hidden="true"/);
 assert.match(h,/id="yt08-result-contribution"/);
 assert.match(h,/id="yt08-practice"/);
 assert.equal(h,fs.readFileSync(new URL('../playables/KillTheKing_AK30_Amblemler_Korundu_Tam_Ekran_Arka_Plan.html',import.meta.url),'utf8'));
});

test('YT08 match lock reflects transitions without unchanged DOM writes',()=>{
 const code=h.match(/const matchLock=panel\.querySelector\('#yt08-match-lock'\);\s*if\(matchLock\.hidden===locked\)matchLock\.hidden=!locked;/)?.[0];
 assert.ok(code);
 let hidden=true,writes=0;
 const el={get hidden(){return hidden;},set hidden(value){hidden=value;writes++;}};
 const sync=locked=>vm.runInNewContext(code,{locked,panel:{querySelector:()=>el}});
 for(let i=0;i<5;i++)sync(false);
 assert.equal(writes,0);assert.equal(hidden,true);
 for(let i=0;i<5;i++)sync(true);
 assert.equal(writes,1);assert.equal(hidden,false);
 for(let i=0;i<5;i++)sync(false);
 assert.equal(writes,2);assert.equal(hidden,true);
});
