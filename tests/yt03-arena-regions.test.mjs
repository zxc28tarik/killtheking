import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {arenaRegion,tallyRegions} from '../qa/yt03_arena_regions.mjs';
test('YT03 QA spatial bins distinguish ground routes, elevated sites and airborne movement',()=>{
 for(const [args,expected] of [[[0,2,1.8,true],'center'],[[20,12,0,true],'courtyard'],[[42,0,7,true],'rampart'],[[0,-28,12,true],'keep'],[[0,0,4,true],'other-elevated'],[[42,0,9,false],'airborne'],[[NaN,0,0,true],'invalid']])assert.equal(arenaRegion(...args),expected);
 assert.deepEqual(tallyRegions([{region:'center',seconds:.1},{region:'center',seconds:.2},{region:'airborne',seconds:1}]),{center:{samples:2,observedFrameSeconds:.1+.2},airborne:{samples:1,observedFrameSeconds:1}});
});
test('YT03 pad keeps original dimensions and launch mechanics, only material styling changes',()=>{
 const html=readFileSync(new URL('../index.html',import.meta.url),'utf8');
 const a=html.indexOf('function createJumpPad('),b=html.indexOf('function createExplosiveBarrel(',a),p=html.slice(a,b);
 assert.match(p,/BoxGeometry\(3\.2, 0\.45, 3\.2\)/);assert.match(p,/BoxGeometry\(2\.5, 0\.2, 2\.5\)/);assert.match(p,/BoxGeometry\(2\.8, 0\.12, 2\.8\)/);
 assert.match(p,/radius: 1\.85, topMesh: top, cooldown: 0/);
 assert.match(p,/MeshBasicMaterial\(\{ color: 0xe5bc66, map:woodMat\.map\|\|null/);
 assert.match(html,/pad\.cooldown = 0\.45;\s*player\.vel\.y = 21\.5/);
});
