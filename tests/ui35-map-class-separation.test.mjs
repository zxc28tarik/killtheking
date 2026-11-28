import test from 'node:test';import assert from 'node:assert/strict';import {readFileSync} from 'node:fs';
const h=readFileSync(new URL('../index.html',import.meta.url),'utf8');
test('single native emblem menu has three maps, four classes and one start button',()=>{
 const menu=h.slice(h.indexOf('<div id="menu-overlay">'),h.indexOf('<script>',h.indexOf('<div id="menu-overlay">')));
 assert.equal([...menu.matchAll(/data-start-class="\d"/g)].length,4);
 for(const id of ['arena-map-controls','meadow-army-demo-btn','native-siege-start','play-btn','arena-quality-select'])assert.ok(menu.includes('id="'+id+'"'));
 assert.doesNotMatch(menu,/<img\b|<template\b|data:image|focus-menu|approved-class/);
 assert.equal([...menu.matchAll(/<svg class="start-emblem"/g)].length,7);
 for(const id of ['ktk-start-map-description','ktk-start-class-description'])assert.match(menu,new RegExp('id="'+id+'"[^>]*aria-live="polite"'));
 assert.match(menu,/aria-label="Meydan Savaşı"/);
 assert.match(menu,/aria-label="Kale Kuşatması"/);
 assert.match(h,/classDescriptions\[player\.classIdx\]/);
 assert.match(h,/if\(nativeSiegeMode\)return;\s*nativeSiegeMode=true;/);
 assert.equal(h,readFileSync(new URL('../playables/KillTheKing_AK30_Amblemler_Korundu_Tam_Ekran_Arka_Plan.html',import.meta.url),'utf8'));
});