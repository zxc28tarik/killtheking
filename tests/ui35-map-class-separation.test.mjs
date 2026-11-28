import test from 'node:test';import assert from 'node:assert/strict';import {readFileSync} from 'node:fs';
const h=readFileSync(new URL('../index.html',import.meta.url),'utf8');
test('UI36 single start screen uses original class artwork and map symbols together',()=>{
 assert.ok(!h.includes('ui32-backdrop'));
 assert.ok(!h.includes("stage('class')"));
 assert.ok(h.includes("stage('main');overlay.dataset.ui32Ready='true'"));
 assert.ok(h.includes("panel.insertBefore(panel.querySelector('.approved-class-gallery'),panel.querySelector('.fm-main'))"));
 assert.ok(h.includes('const shapes={arena:'));
 assert.equal(h,readFileSync(new URL('../playables/KillTheKing_AK30_Amblemler_Korundu_Tam_Ekran_Arka_Plan.html',import.meta.url),'utf8'));
});
