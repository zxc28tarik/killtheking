import test from 'node:test';import assert from 'node:assert/strict';import {readFileSync} from 'node:fs';
const h=readFileSync(new URL('../index.html',import.meta.url),'utf8');
test('UI35 class artwork is never copied onto the map screen',()=>{
 assert.ok(!h.includes('ui32-backdrop'));
 assert.ok(h.includes('>#focus-menu[data-stage=map],'));
 assert.ok(h.includes('radial-gradient(ellipse at 50% 42%,#35433f'));
 assert.ok(h.includes('[data-stage=map] .approved-class-gallery{display:none!important}'));
 assert.ok(h.includes('const shapes={arena:'));
 assert.equal(h,readFileSync(new URL('../playables/KillTheKing_AK30_Amblemler_Korundu_Tam_Ekran_Arka_Plan.html',import.meta.url),'utf8'));
});
