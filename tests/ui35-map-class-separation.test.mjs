import test from 'node:test';import assert from 'node:assert/strict';import {readFileSync} from 'node:fs';
const h=readFileSync(new URL('../index.html',import.meta.url),'utf8');
test('single image-free native menu has three maps, four classes and one start button',()=>{
 const menu=h.slice(h.indexOf('<div id="menu-overlay">'),h.indexOf('<script>',h.indexOf('<div id="menu-overlay">')));
 assert.equal([...menu.matchAll(/data-start-class="\d"/g)].length,4);
 for(const id of ['arena-map-controls','meadow-army-demo-btn','native-siege-start','play-btn','arena-quality-select'])assert.ok(menu.includes('id="'+id+'"'));
 assert.doesNotMatch(menu,/<img\b|<svg\b|<template\b|data:image|focus-menu|approved-class/);
 assert.match(h,/if\(nativeSiegeMode\)return;\s*nativeSiegeMode=true;/);
 assert.equal(h,readFileSync(new URL('../playables/KillTheKing_AK30_Amblemler_Korundu_Tam_Ekran_Arka_Plan.html',import.meta.url),'utf8'));
});