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
