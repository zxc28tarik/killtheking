import {readFileSync} from 'node:fs';
// QA candidate only. Never writes index.html or the canonical offline mirror.
export function buildRec09dCandidate(html=readFileSync('index.html','utf8')){
 const original=readFileSync('recovered/native-siege/native-siege-wall-access-v32.js','utf8');
 function one(s,a,b){if(s.split(a).length!==2)throw Error('nonunique REC09D anchor: '+a);return s.replace(a,()=>b);}
 const source=one(original,'physical(bridgeX,8.86,e.minZ-.8,12.4,.28,8.0,','physical(bridgeX,8.86,e.minZ-1.8,12.4,.28,3.6,');
 html=one(html,'const KTKSiegeInteriorV31=(()=>{',source+'\nconst KTKSiegeInteriorV31=(()=>{');
 html=one(html,'nativeSiegeWallBoxes.push(...nativeSiegeInteriorV31.wallBoxes);',
 'nativeSiegeWallBoxes.push(...nativeSiegeInteriorV31.wallBoxes);\n'+
 `        const nativeSiegeWallAccessV32=KTKSiegeWallAccessV32.install(
          THREE,nativeSiegeParts,nativeSiegeMesh,nativeSiegeAabb,
          {stone:nativeSiegeStone,wood:nativeSiegeWood});
        nativeSiegeWallAccessV32.root.visible=false;
        // Static elevated collision is separate from the existing ground navigation list.
        const rec09dUpperBoxes=nativeSiegeWallAccessV32.wallBoxes;
        function rec09dSyncWallAccess(enabled){
          const w=nativeSiegeWallAccessV32;
          for(const [list,items] of [[castleMapData.ramps,w.ramps],
             [castleMapData.colliders,w.wallBoxes],[castleMapData.worldMeshes,w.highCoverAndRampShotMeshes]]){
            for(const item of items){
              const i=list.indexOf(item);
              if(enabled&&i<0)list.push(item);
              if(!enabled&&i>=0)list.splice(i,1);
            }
          }
          if(arenaMap==='castle'){
            for(const r of w.ramps){
              const i=ramps.indexOf(r);
              if(enabled&&i<0)ramps.push(r);
              if(!enabled&&i>=0)ramps.splice(i,1);
            }
          }
          w.root.visible=enabled;
          if(meadowBattleState)meadowBattleState.rec09dUpperBoxes=enabled?rec09dUpperBoxes:[];
        }`);
 html=one(html,'          syncSiegeGateRaycast();\n          // Both player movement', '          syncSiegeGateRaycast();\n          rec09dSyncWallAccess(enabled);\n          // Both player movement');
 // World-space intersection already supports 3D boxes. Keep navigation arrays,
 // existing obstacle refresh calls and render-height implementation unchanged.
 html=one(html,'  for(const box of state.worldObstacles||[])\n   best=Math.min(best,boxRayEntry(origin,ray,range,box));',
 '  for(const box of state.worldObstacles||[])\n   best=Math.min(best,boxRayEntry(origin,ray,range,box));\n  if(state.rec09dUpperBoxes)for(const box of state.rec09dUpperBoxes)\n   best=Math.min(best,boxRayEntry(origin,ray,range,box));');
 return html;
}
