import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const h=readFileSync(new URL('../index.html',import.meta.url),'utf8');
test('Only the new entry form starts a selected match; canvas only resumes',()=>{
 assert.match(h,/id="ktk-entry-form"/);
 assert.match(h,/form\.addEventListener\('submit'/);
 assert.match(h,/meadowBattleMode=q\.map!=='arena'/);
 assert.match(h,/nativeSiegeMode=q\.map==='siege'/);
 assert.doesNotMatch(h,/if\(arenaMatch\.phase==='menu'\)resetFreeForAllRound\(\)/);
 assert.doesNotMatch(h,/data-approved-class|data-focus-map|id="play-btn"|returnToMainMenu/);
});

test('MENU-07: removed entry implementations cannot return in HTML, CSS or scripts',()=>{
 const forbidden=['menu-overlay','focus-menu','ktk-engine-menu-bindings','data-focus-map','data-approved-class','returnToMainMenu','ktk-ui32-controller','native-siege-start','ktk-source-siege','data-ktk-launch','yt08-practice','yt08-match-lock'];
 for(const token of forbidden)assert.equal(h.includes(token),false,token);
 assert.doesNotMatch(h,/\bplay-btn\b(?<!replay-btn)/);
 for(const id of ['ktk-entry','ktk-entry-style','ktk-entry-form','ktk-entry-start','ktk-entry-return']){
  assert.equal(h.split('id="'+id+'"').length-1,1,id);
 }
 assert.equal(h.split('function bindKtkEntry(){').length-1,1);
 assert.equal(h.split('bindKtkEntry();').length-1,1);
 const entry=h.match(/<section id="ktk-entry"[\s\S]*?<\/section>/)[0];
 assert.equal((entry.match(/<svg\b/g)||[]).length,7);
 assert.equal((entry.match(/type="submit"/g)||[]).length,1);
});
