        function createGrassChunkSet(){
            const root=new THREE.Group(),hero=new THREE.Group();
            root.name='Nearby meadow turf (spatial batches)';
            hero.name='Meshy medieval grass / spatial batches';
            root.count=12000;hero.count=7200;
            const first=ArenaMeadowGrass.createNearbyTufts(THREE,192);
            first.geometry.scale(.40,.40,.40);
            const heroGeometry=makeMeshyGrassGeometry();
            const heroMaterial=new THREE.MeshLambertMaterial({
                color:0xffffff,vertexColors:true,side:THREE.DoubleSide
            });
            const chunks=[];
            const configure=mesh=>{
                mesh.castShadow=false;mesh.receiveShadow=false;
                mesh.frustumCulled=false;mesh.visible=false;
                mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
                mesh.instanceMatrix.onUpload(()=>{mesh.instanceMatrix.updateRange.count=-1;});
            };
            for(let i=0;i<25;i++){
                const simple=i===0?first:new THREE.InstancedMesh(first.geometry,first.material,192);
                const detail=new THREE.InstancedMesh(heroGeometry,heroMaterial,288);
                configure(simple);configure(detail);
                root.add(simple);hero.add(detail);
                chunks.push({simple,detail,bounds:new THREE.Box3(),tiles:new Array(4)});
            }
            Object.assign(root.userData,{
                ktkMeshyGrassHero:hero,chunks,lastTileX:Infinity,lastTileZ:Infinity,
                tileWorldX:new Int32Array(100).fill(2147483647),
                tileWorldZ:new Int32Array(100).fill(2147483647),
                tileObject:new THREE.Object3D(),tileColor:new THREE.Color(),
                solidSpec:null,solidProps:[],lastRegeneratedTiles:0,
                frustum:new THREE.Frustum(),viewProjection:new THREE.Matrix4(),tileCullBox:new THREE.Box3(),
                visibleChunks:0,coarseVisibleChunks:0,seamChunksRejected:0,scheduledComponents:0
            });
            return root;
        }
        function grassChunkAddress(slot){
            const x=slot%10,z=Math.floor(slot/10);
            return {chunk:Math.floor(z/2)*5+Math.floor(x/2),sub:(z%2)*2+x%2};
        }
        // r128 exposes a single contiguous updateRange in scalar components.
        // Merge any outstanding range if a culled chunk has not uploaded yet.
        function markGrassRange(attribute,offset,count){
            const r=attribute.updateRange;
            if(r.count<0){r.offset=offset;r.count=count;}
            else{const end=Math.max(r.offset+r.count,offset+count);
                r.offset=Math.min(r.offset,offset);r.count=end-r.offset;}
            attribute.needsUpdate=true;
        }
        function updateNearbyTuftsOptimized(mesh,spec,x,z){
            if(!mesh||!Number.isFinite(x)||!Number.isFinite(z))return false;
            const tileSize=ArenaMeadowGrass.NEAR_TILE_SIZE;
            const tileX=Math.floor(x/tileSize),tileZ=Math.floor(z/tileSize);
            const data=mesh.userData;
            if(data.lastTileX===tileX&&data.lastTileZ===tileZ&&data.solidSpec===spec)return false;
            if(data.solidSpec!==spec){
                data.solidProps=spec.boxes.filter(b=>b.solid);data.solidSpec=spec;
                data.tileWorldX.fill(2147483647);data.tileWorldZ.fill(2147483647);
            }
            const originX=tileX-5,originZ=tileZ-5;
            const shiftX=optGrassMod(originX,OPT_GRASS_GRID),shiftZ=optGrassMod(originZ,OPT_GRASS_GRID);
            const props=data.solidProps,object=data.tileObject,color=data.tileColor;
            const dirty=new Set();
            let regenerated=0;
            for(let slot=0;slot<OPT_GRASS_SLOTS;slot++){
                const localX=optGrassMod(slot%OPT_GRASS_GRID-shiftX,OPT_GRASS_GRID);
                const localZ=optGrassMod(Math.floor(slot/OPT_GRASS_GRID)-shiftZ,OPT_GRASS_GRID);
                const worldTileX=originX+localX,worldTileZ=originZ+localZ;
                if(data.tileWorldX[slot]===worldTileX&&data.tileWorldZ[slot]===worldTileZ)continue;
                data.tileWorldX[slot]=worldTileX;data.tileWorldZ[slot]=worldTileZ;regenerated++;
                const address=grassChunkAddress(slot),chunk=data.chunks[address.chunk],sub=address.sub;
                const minX=worldTileX*tileSize,minZ=worldTileZ*tileSize;
                chunk.tiles[sub]={x:minX,z:minZ};dirty.add(chunk);
                const tileProps=props.filter(b=>
                    minX<b.x+b.w/2+.7&&minX+tileSize>b.x-b.w/2-.7&&
                    minZ<b.z+b.d/2+.7&&minZ+tileSize>b.z-b.d/2-.7);
                let simpleIndex=sub*48,heroIndex=sub*72;
                for(let n=0;n<120;n++){
                    const rng=optGrassRandom((Math.imul(worldTileX,73856093)^
                        Math.imul(worldTileZ,19349663)^Math.imul(n+1,83492791)^0xdecafbad)>>>0);
                    const offsetX=rng(),offsetZ=rng();
                    const px=(worldTileX+offsetX)*tileSize,pz=(worldTileZ+offsetZ)*tileSize;
                    const blocked=Math.abs(px)>=spec.half-ArenaMeadowGrass.EDGE_INSET||
                        Math.abs(pz)>=spec.half-ArenaMeadowGrass.EDGE_INSET||tileProps.some(b=>
                            Math.abs(px-b.x)<b.w/2+.7&&Math.abs(pz-b.z)<b.d/2+.7);
                    object.position.set(px,.02,pz);
                    object.rotation.set(0,rng()*6.28318530718,0);
                    const size=.46+.3*rng(),height=.34+.44*rng();
                    object.scale.set(blocked?0:size,blocked?0:height,blocked?0:size);
                    object.updateMatrix();
                    // 3 of every 5 nearby slots use the new model; 2 retain simple blades.
                    // With 2,700 distant tufts: 7,200 / 14,700 ~= 49% new grass.
                    const shade=ArenaMeadowGrass.PALETTE[Math.floor(rng()*ArenaMeadowGrass.PALETTE.length)];
                    if(n%5<3){chunk.detail.setMatrixAt(heroIndex++,object.matrix);}
                    else{
                        chunk.simple.setMatrixAt(simpleIndex,object.matrix);
                        chunk.simple.setColorAt(simpleIndex++,color.setHex(shade));
                    }
                }
                const colors=chunk.simple.instanceColor;
                if(!chunk.colorConfigured){
                    colors.setUsage(THREE.DynamicDrawUsage);
                    colors.onUpload(()=>{colors.updateRange.count=-1;});
                    chunk.colorConfigured=true;
                }
                markGrassRange(chunk.simple.instanceMatrix,sub*48*16,48*16);
                markGrassRange(colors,sub*48*3,48*3);
                markGrassRange(chunk.detail.instanceMatrix,sub*72*16,72*16);
            }
            let scheduledComponents=0;
            for(const c of dirty){
                const bounds=c.bounds;bounds.makeEmpty();
                // Direct scalar union avoids per-frame allocation; margins exceed all blades.
                for(const tile of c.tiles){
                    if(!tile)continue;
                    bounds.min.x=Math.min(bounds.min.x,tile.x-1);
                    bounds.min.y=-1;bounds.min.z=Math.min(bounds.min.z,tile.z-1);
                    bounds.max.x=Math.max(bounds.max.x,tile.x+tileSize+1);
                    bounds.max.y=2;bounds.max.z=Math.max(bounds.max.z,tile.z+tileSize+1);
                }
                scheduledComponents+=c.simple.instanceMatrix.updateRange.count+
                    c.simple.instanceColor.updateRange.count+c.detail.instanceMatrix.updateRange.count;
            }
            data.lastTileX=tileX;data.lastTileZ=tileZ;
            data.lastRegeneratedTiles=regenerated;data.scheduledComponents=scheduledComponents;
            return regenerated>0;
        }
        function cullGrassChunks(root,viewCamera){
            const data=root.userData;
            viewCamera.updateMatrixWorld();
            data.viewProjection.multiplyMatrices(viewCamera.projectionMatrix,viewCamera.matrixWorldInverse);
            data.frustum.setFromProjectionMatrix(data.viewProjection);
            let visible=0,coarse=0;
            const tileSize=ArenaMeadowGrass.NEAR_TILE_SIZE,box=data.tileCullBox;
            for(const c of data.chunks){
                const broad=!c.bounds.isEmpty()&&data.frustum.intersectsBox(c.bounds);
                if(broad)coarse++;
                // OPT14: toroidal wrapping can put four world tiles far apart.
                // Test each actual padded tile, not the empty space between them.
                let mask=0,known=0;
                if(broad)for(let t=0;t<4;t++){
                    const tile=c.tiles[t];
                    if(!tile)continue;
                    known++;
                    box.min.set(tile.x-1,-1,tile.z-1);
                    box.max.set(tile.x+tileSize+1,2,tile.z+tileSize+1);
                    if(data.frustum.intersectsBox(box))mask|=1<<t;
                }
                const show=mask!==0;
                c.tileVisibilityMask=known===4?mask:null;
                c.simple.visible=show;c.detail.visible=show;
                if(show)visible++;
            }
            data.coarseVisibleChunks=coarse;data.seamChunksRejected=coarse-visible;
            data.visibleChunks=visible;return visible;
        }
        // OPT34: cached render-only tile prefixes. Canonical tile storage,
        // outstanding source uploads and source versions are never modified.
        // Grass is constructed once and lives for the lifetime of this scene.
        function createGrassDrawCompaction(THREE,root){
            const cache=new Map(),records=[];
            const stats={submittedSlots:0,omittedSlots:0,prefixBatches:0,rebuiltBatches:0,reusedBatches:0,copiedComponents:0,cacheBytes:0};
            function restore(){
                for(const r of records){
                    r.mesh.instanceMatrix=r.matrix;r.mesh.instanceColor=r.color;r.mesh.count=r.count;
                }
                records.length=0;
            }
            function prepare(){
                restore();
                for(const k of Object.keys(stats))if(k!=='cacheBytes')stats[k]=0;
                try{
                    for(const c of root.userData.chunks){
                        const mask=c.tileVisibilityMask;
                        for(const [mesh,tileSlots] of [[c.simple,48],[c.detail,72]]){
                            if(!mesh.visible)continue;
                            const count=mesh.count,matrix=mesh.instanceMatrix,color=mesh.instanceColor;
                            stats.submittedSlots+=count;
                            if(!Number.isInteger(mask)||mask<=0||mask>=15||mesh.castShadow||
                                count!==4*tileSlots||matrix.itemSize!==16||(matrix.meshPerAttribute??1)!==1||
                                matrix.array.length!==count*16||!(matrix.array instanceof Float32Array)||
                                (color&&(color.itemSize!==3||(color.meshPerAttribute??1)!==1||color.array.length!==count*3||!(color.array instanceof Float32Array))))continue;
                            const slots=[];
                            for(let t=0;t<4;t++)if(mask&(1<<t))slots.push(t);
                            const nextCount=slots.length*tileSlots;
                            records.push({mesh,matrix,color,count});
                            if(mask===(1<<slots.length)-1){
                                stats.prefixBatches++;
                            }else{
                                let entry=cache.get(mesh);
                                if(!entry){
                                    entry={matrix:new THREE.BufferAttribute(new Float32Array(matrix.array.length),16).setUsage(THREE.DynamicDrawUsage),
                                        color:color?new THREE.BufferAttribute(new Float32Array(color.array.length),3).setUsage(THREE.DynamicDrawUsage):null};
                                    cache.set(mesh,entry);
                                    stats.cacheBytes+=entry.matrix.array.byteLength+(entry.color?.array.byteLength??0);
                                }
                                if(entry.matrix.array.length!==matrix.array.length||!!entry.color!==!!color||
                                   (color&&entry.color.array.length!==color.array.length)){records.pop();continue;}
                                if(entry.mask!==mask||entry.source!==matrix||entry.sourceVersion!==matrix.version||
                                    entry.sourceColor!==color||entry.colorVersion!==color?.version){
                                    let dst=0;
                                    for(const t of slots){
                                        const a=t*tileSlots*16;
                                        entry.matrix.array.set(matrix.array.subarray(a,a+tileSlots*16),dst*16);
                                        if(color){
                                            const b=t*tileSlots*3;
                                            entry.color.array.set(color.array.subarray(b,b+tileSlots*3),dst*3);
                                        }
                                        dst+=tileSlots;
                                    }
                                    entry.matrix.needsUpdate=true;if(entry.color)entry.color.needsUpdate=true;
                                    entry.mask=mask;entry.source=matrix;entry.sourceVersion=matrix.version;
                                    entry.sourceColor=color;entry.colorVersion=color?.version;
                                    stats.rebuiltBatches++;stats.copiedComponents+=nextCount*(16+(color?3:0));
                                }else stats.reusedBatches++;
                                mesh.instanceMatrix=entry.matrix;mesh.instanceColor=entry.color;
                            }
                            mesh.count=nextCount;stats.submittedSlots-=count-nextCount;stats.omittedSlots+=count-nextCount;
                        }
                    }
                }catch(e){restore();throw e;}
                return stats;
            }
            return {prepare,restore,status:()=>({...stats})};
        }
        function updateActiveMeadowGrass(){
            if(ktkMeshyGrassHero)
                ktkMeshyGrassHero.visible=arenaMap==='meadow'&&!!meadowDenseGrass?.visible;
            if(arenaMap!=='meadow'||!meadowDenseGrass||!meadowDenseGrass.visible)return false;
            const changed=updateNearbyTuftsOptimized(meadowDenseGrass,meadowSpec,player.pos.x,player.pos.z);
            return changed;
        }
        // KTK-TIME-01: match clock follows bounded simulation budget; excess wall time is diagnostic only.

        // FIELD-02: authentic army soldier sidearms, without changing native G5.4 identities.
        // Ranged infantry strike only when physically crowded; pikes exploit their
        // visibly longer polearms only beyond the native short-spear range.
        function stepFieldSecondaryWeapons(state){
            if(!state||state.winner)return 0;
            let strikes=0;
            const now=state.elapsed;
            for(const soldier of state.soldiers){
                if(!soldier.alive)continue;
                const ranged=soldier.type==='bow'||soldier.type==='musket';
                const pike=soldier.type==='pike';
                if(!ranged&&!pike)continue;
                // Pikemen draw their sword only when the primary spear is
                // recovering; do not double-hit during the original thrust.
                if(pike&&soldier.attackPose>0)continue;
                const sword=ranged||(pike&&soldier.reload>0);
                if(sword&&now<(soldier.fieldSwordReadyAt??0))continue;
                const reach=sword?3.45:6.8,minReach=sword?.8:5.45;
                let nearest=null,best=reach;
                for(const enemy of ArenaArmyBattle.nearbySoldiers(state,soldier.x,soldier.z,reach)){
                    if(!enemy.alive||enemy.team===soldier.team)continue;
                    const distance=Math.hypot(enemy.x-soldier.x,enemy.z-soldier.z);
                    if(distance<minReach||distance>=best)continue;
                    if(!ArenaArmyBattle.meleeElevationReach(soldier,enemy,reach))continue;
                    const facing=(Math.sin(soldier.facing)*(enemy.x-soldier.x)+
                        Math.cos(soldier.facing)*(enemy.z-soldier.z))/Math.max(.01,distance);
                    if(facing<.45)continue;
                    const from={x:soldier.x,y:(soldier.siegeY||0)+1.5,z:soldier.z};
                    const to={x:enemy.x,y:(enemy.siegeY||0)+1.5,z:enemy.z};
                    if(ArenaArmyBattle.worldLineBlocked(state,from,to)||
                       ArenaArmyBattle.friendlyFireLaneBlocked(state,soldier,enemy))continue;
                    nearest=enemy;best=distance;
                }
                if(!nearest)continue;
                const eventStart=state.combatEvents.length;
                const hit=ArenaArmyBattle.damageSoldier(state,nearest.id,sword?17:19,
                    {attackerId:soldier.id,weapon:sword?'sword':'spear',zone:'body'});
                if(!hit)continue;
                for(let j=eventStart;j<state.combatEvents.length;j++){
                    const e=state.combatEvents[j];
                    if(e.attackerId===soldier.id&&e.targetId===nearest.id)
                        e.fieldWeapon=sword?'sword':'pike';
                }
                if(sword){
                    soldier.fieldSwordReadyAt=now+1.25+(soldier.id%5)*.07;
                    soldier.fieldSwordDrawnUntil=now+.28;
                }else soldier.reload=ArenaArmyBattle.TYPES.pike.cooldown;
                soldier.attackPose=.32;
                strikes++;
                if(state.winner)break;
            }
            return strikes;
        }
        function runActiveFrame(rawDt,remaining,isPlaying,advance){
            if(!Number.isFinite(rawDt)||rawDt<=0||!Number.isFinite(remaining)||remaining<=0)return;
            const simulated=Math.min(rawDt,remaining,.20);
            const wall=simulated===remaining&&rawDt<=.20?simulated:rawDt;
            const steps=Math.max(1,Math.ceil(simulated/.05-1e-9));
            for(let i=0;i<steps&&isPlaying();i++){
                const sim=i===steps-1?simulated-(simulated/steps)*i:simulated/steps;
                const wallShare=i===steps-1?wall-(wall/steps)*i:wall/steps;
                advance(sim,sim,wallShare);
            }
        }
        // OPT-04 ME3: render-only visibility compaction for the open battlefield.
        // Stable soldier slots/matrices are restored before the next simulation
        // step; no model, animation, collision, AI or soldier count is changed.
        // Siege is deliberately excluded until elevated actor bounds are audited.
