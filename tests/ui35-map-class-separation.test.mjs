import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const h=readFileSync(new URL('../index.html',import.meta.url),'utf8');
test('MENU-DELETE01 direct canvas start without replacement selection controls',()=>{
 assert.match(h,/canvas\.addEventListener\('click',\(\)=>\{/);
 assert.match(h,/if\(arenaMatch\.phase==='menu'\)resetFreeForAllRound\(\)/);
 assert.doesNotMatch(h,/data-approved-class|data-focus-map|id="play-btn"|returnToMainMenu|const shapes=\{arena:/);
});
