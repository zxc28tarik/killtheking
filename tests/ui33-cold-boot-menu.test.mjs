import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const h=readFileSync(new URL('../index.html',import.meta.url),'utf8');
test('MENU-START01 new main menu exists while obsolete selectors are absent',()=>{
 for(const token of ['menu-overlay','focus-menu','ktk-engine-menu-bindings','ktk-ui32-loading','ktk-ui32-boot','ktk-ui32-controller','KTKFocusMenuV26'])assert.equal(h.includes(token),false,token);
 assert.match(h,/id="game-canvas"/);
 assert.match(h,/id="ktk-main-menu"/);
 assert.match(h,/id="ktk-menu-play"/);
 assert.match(h,/id="ktk-menu-settings"/);
 assert.match(h,/id="ktk-menu-help"/);
 assert.match(h,/id="ktk-menu-class-panel"/);
 assert.match(h,/id="ktk-class-confirm"/);
 for(let i=0;i<4;i++)assert.match(h,new RegExp('data-ktk-class="'+i+'"'));
 assert.match(h,/id="ktk-startup-error"|getElementById\('ktk-startup-error'\)/);
});
test('MENU-START02 removed legacy class and map selectors stay absent',()=>{
 for(const token of ['data-focus-map','data-approved-class','data-arena-map','native-siege-start','approved-gallery','data:image/jpeg','data:image/webp','arena-map-controls'])assert.equal(h.includes(token),false,token);
 assert.equal(h,readFileSync(new URL('../playables/KillTheKing_AK30_Amblemler_Korundu_Tam_Ekran_Arka_Plan.html',import.meta.url),'utf8'));
});
