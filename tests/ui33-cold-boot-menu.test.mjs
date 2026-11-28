import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const h=readFileSync(new URL('../index.html',import.meta.url),'utf8');
test('single cold-boot cover and static new text menu',()=>{
 const guard=h.indexOf('<style id="ktk-start-menu-style">');
 assert.ok(guard>=0&&guard<h.indexOf('<script')&&guard<h.indexOf('</head>'));
 assert.match(h,/#menu-overlay:not\(\[data-menu-ready\]\),#menu-overlay\.hidden\{display:none!important\}/);
 assert.match(h,/overlay\.dataset\.menuReady='true';\s*document\.getElementById\('ktk-start-loading'\)\.remove\(\)/);
 assert.ok(h.indexOf('id="ktk-start-loading"')<h.indexOf('id="menu-overlay"'));
 assert.doesNotMatch(h,/ktk-engine-menu-bindings|KTKFocusMenuV26|ktk-approved-art-template|ktk-ui32-controller|ui32Ready/);
 assert.equal(h,readFileSync(new URL('../playables/KillTheKing_AK30_Amblemler_Korundu_Tam_Ekran_Arka_Plan.html',import.meta.url),'utf8'));
});