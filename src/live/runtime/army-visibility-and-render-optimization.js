        function createMeadowArmyVisibility(THREE,visual,matrixPolicy=null){
            const frustum=new THREE.Frustum(),viewProjection=new THREE.Matrix4(),
                sphere=new THREE.Sphere(),roles=[],records=[];
            const stats={alive:0,visible:0,culledAlive:0,dead:0,fullTriangles:0,submittedTriangles:0,emptyRoleMeshes:0,prefixOnlyRoleMeshes:0,matrixFloatsCopied:0};
            let prepared=false;
            for(const [type,role] of Object.entries(visual.roles)){
                let radius=0,triangles=0;
                const meshes=[];
                for(const part of Object.values(role.parts)){
                    const scale=Math.max(Math.abs(part.scale.x),Math.abs(part.scale.y),Math.abs(part.scale.z));
                    for(const mesh of part.meshes){
                        if(!mesh.geometry.boundingSphere)mesh.geometry.computeBoundingSphere();
                        const b=mesh.geometry.boundingSphere;
                        radius=Math.max(radius,part.position.length()+scale*(b.center.length()+b.radius));
                        triangles+=(mesh.geometry.index?.count??mesh.geometry.attributes.position.count)/3;
                        meshes.push({mesh,backup:new Float32Array(mesh.instanceMatrix.array.length)});
                    }
                }
                roles.push({type,role,radius:radius+.15,triangles,meshes,slots:[]});
            }
            function restore(){
                if(!prepared)return;
                for(const r of records){
                    // OPT10 ME: an entirely culled class had no matrix changes,
                    // so restoring count/visibility needs no GPU buffer dirty mark.
                    if(r.matrixChanged){
                        if(r.originalArray){
                            // OPT29: the simulation's original buffer was never overwritten.
                            r.mesh.instanceMatrix.array=r.originalArray;
                            r.originalArray=null;
                        }else{
                            r.mesh.instanceMatrix.array.set(r.backup.subarray(r.firstFloat,r.endFloat),r.firstFloat);
                            stats.matrixFloatsCopied+=r.endFloat-r.firstFloat;
                        }
                        r.mesh.instanceMatrix.needsUpdate=true;
                    }
                    r.mesh.count=r.oldCount;r.mesh.visible=r.oldVisible;
                }
                records.length=0;prepared=false;
            }
            function prepare(battle,camera){
                restore();
                camera.updateMatrixWorld();
                visual.group.updateWorldMatrix(true,false);
                viewProjection.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse);
                frustum.setFromProjectionMatrix(viewProjection);
                Object.assign(stats,{alive:0,visible:0,culledAlive:0,dead:0,fullTriangles:0,submittedTriangles:0,emptyRoleMeshes:0,prefixOnlyRoleMeshes:0,matrixFloatsCopied:0});
                prepared=true;
                try{
                    if(matrixPolicy)matrixPolicy.begin();
                    for(const entry of roles){
                        const {role,radius,triangles,meshes,slots}=entry;
                        slots.length=0;let visibleAlive=0;
                        stats.fullTriangles+=triangles*role.slots.size;
                        for(const [id,slot] of role.slots){
                            const unit=battle.soldiers[id];
                            if(!unit?.alive){stats.dead++;if(!unit||!visual.isFalling?.(id))continue;}
                            else stats.alive++;
                            if(matrixPolicy){
                                if(matrixPolicy.visible(role,slot,frustum)){slots.push(slot);if(unit.alive)visibleAlive++;}
                                else if(unit.alive)stats.culledAlive++;
                                continue;
                            }
                            sphere.center.set(unit.x,0,unit.z);sphere.radius=radius;
                            sphere.applyMatrix4(visual.group.matrixWorld);
                            // Invalid bounds must never make a living soldier disappear.
                            const finite=Number.isFinite(sphere.radius)&&Number.isFinite(sphere.center.x)&&
                                Number.isFinite(sphere.center.y)&&Number.isFinite(sphere.center.z);
                            if(!finite||frustum.intersectsSphere(sphere)){slots.push(slot);if(unit.alive)visibleAlive++;}
                            else if(unit.alive)stats.culledAlive++;
                        }
                        slots.sort((a,b)=>a-b);
                        stats.visible+=visibleAlive;
                        stats.submittedTriangles+=triangles*slots.length;
                        if(slots.length===role.slots.size)continue;
                        // OPT19: sorted unique slots always satisfy slots[i] >= i.
                        // A contiguous visible prefix only needs a count change.
                        let first=0;
                        while(first<slots.length&&slots[first]===first)first++;
                        const firstFloat=first*16,endFloat=slots.length*16;
                        for(const record of meshes){
                            const mesh=record.mesh,array=mesh.instanceMatrix.array;
                            record.oldCount=mesh.count;record.oldVisible=mesh.visible;
                            record.firstFloat=firstFloat;record.endFloat=endFloat;
                            record.matrixChanged=false;record.originalArray=null;
                            records.push(record);
                            if(first<slots.length){
                                const changed=endFloat-firstFloat;
                                // OPT29: use the existing same-size scratch buffer only
                                // when full copy + compaction costs less than backup,
                                // compaction and restore. Keep the unused suffix exact.
                                if(array.length<2*changed&&record.backup.length===array.length){
                                    record.backup.set(array);
                                    for(let i=first;i<slots.length;i++){
                                        const src=slots[i]*16;
                                        record.backup.copyWithin(i*16,src,src+16);
                                    }
                                    record.originalArray=array;
                                    mesh.instanceMatrix.array=record.backup;
                                    record.matrixChanged=true;
                                    stats.matrixFloatsCopied+=array.length+changed;
                                }else{
                                    // Ascending copies cannot overwrite a later source.
                                    record.backup.set(array.subarray(firstFloat,endFloat),firstFloat);
                                    record.matrixChanged=true;
                                    for(let i=first;i<slots.length;i++){
                                        const src=slots[i]*16;
                                        array.copyWithin(i*16,src,src+16);
                                    }
                                    stats.matrixFloatsCopied+=2*changed;
                                }
                                // r128 uploads the current array on this same attribute.
                                mesh.instanceMatrix.needsUpdate=true;
                            }else if(slots.length){
                                stats.prefixOnlyRoleMeshes++;
                            }else{
                                stats.emptyRoleMeshes++;
                                mesh.visible=false;
                            }
                            mesh.count=slots.length;
                        }
                    }
                }catch(e){restore();throw e;}
                return stats;
            }
            return {prepare,restore,status:()=>({...stats,...(matrixPolicy?.status?.()??{})})};
        }
        // OPT13: unlike the flat Meadow approximation, Siege uses the actual
        // post-animation joint matrices (including tower climb/fall height).
        // The pinned ArenaArmyRender writes identical slot matrices to all
        // material batches of one rig joint; the tower offset does the same.
        // Bound all geometry for each joint, not just the torso/actor origin.
        // OPT27: conservative upper bound of the affine linear stretch.
        // Largest eigenvalue of A^T A is bounded by its maximum absolute row sum
        // and by its trace. Rigid rotations no longer inflate the radius by sqrt(3).
        function siegeAffineRadiusScale(e){
            if(e[3]!==0||e[7]!==0||e[11]!==0||e[15]!==1)return Infinity;
            const x=e[0]*e[0]+e[1]*e[1]+e[2]*e[2],
                y=e[4]*e[4]+e[5]*e[5]+e[6]*e[6],
                z=e[8]*e[8]+e[9]*e[9]+e[10]*e[10],
                xy=Math.abs(e[0]*e[4]+e[1]*e[5]+e[2]*e[6]),
                xz=Math.abs(e[0]*e[8]+e[1]*e[9]+e[2]*e[10]),
                yz=Math.abs(e[4]*e[8]+e[5]*e[9]+e[6]*e[10]);
            const bound=Math.min(x+y+z,Math.max(x+xy+xz,y+xy+yz,z+xz+yz));
            if(!Number.isFinite(bound)||bound<0)return Infinity;
            return Math.sqrt(bound)*(1+1e-12);
        }
        // OPT30: exact support of a conservative local AABB under an affine
        // transform, without allocating corners or approximating with a large sphere.
        function siegeJointBoxIntersects(planes,e,box){
            if(!box)return true;
            const {cx,cy,cz,hx,hy,hz}=box;
            const x=e[0]*cx+e[4]*cy+e[8]*cz+e[12],
                y=e[1]*cx+e[5]*cy+e[9]*cz+e[13],
                z=e[2]*cx+e[6]*cy+e[10]*cz+e[14];
            for(const p of planes){
                const a=p.normal.x,b=p.normal.y,c=p.normal.z;
                const d=a*x+b*y+c*z+p.constant;
                const r=hx*Math.abs(a*e[0]+b*e[1]+c*e[2])+
                    hy*Math.abs(a*e[4]+b*e[5]+c*e[6])+
                    hz*Math.abs(a*e[8]+b*e[9]+c*e[10]);
                if(!Number.isFinite(d)||!Number.isFinite(r))return true;
                const tolerance=1e-9*(1+Math.abs(a*x)+Math.abs(b*y)+Math.abs(c*z)+Math.abs(p.constant)+r);
                if(d+r < -tolerance)return false;
            }
            return true;
        }
        function createSiegeArmyVisibility(THREE,visual,fastTransforms=true){
            const joints=new Map(),local=new THREE.Matrix4(),world=new THREE.Matrix4(),
                sphere=new THREE.Sphere(),identity=new THREE.Matrix4();
            const metrics={jointWorldMultiplies:0,jointIdentityBypasses:0,jointParentTraversals:0,jointParentBypasses:0};
            // OPT32: the enclosing compactor has already updated visual.group.
            // Direct children do not need to recursively update the same parent.
            function updateJointWorld(mesh){
                const needsParents=!fastTransforms||mesh.parent!==visual.group;
                mesh.updateWorldMatrix(needsParents,false);
                if(needsParents)metrics.jointParentTraversals++;
                else metrics.jointParentBypasses++;
            }
            for(const role of Object.values(visual.roles)){
                const parts=[];
                for(const part of Object.values(role.parts)){
                    if(!part.meshes.length)continue;
                    let radius=0,boxSafe=true;
                    const bounds=new THREE.Box3();
                    for(const mesh of part.meshes){
                        if(!mesh.geometry.boundingSphere)mesh.geometry.computeBoundingSphere();
                        const bound=mesh.geometry.boundingSphere;
                        radius=Math.max(radius,bound.center.length()+bound.radius);
                        if(!mesh.geometry.boundingBox)mesh.geometry.computeBoundingBox();
                        const b=mesh.geometry.boundingBox;
                        if(!b||b.isEmpty()||![b.min.x,b.min.y,b.min.z,b.max.x,b.max.y,b.max.z].every(Number.isFinite))boxSafe=false;
                        else bounds.union(b);
                    }
                    let box=null;
                    if(boxSafe&&!bounds.isEmpty()){
                        const center=bounds.getCenter(new THREE.Vector3()),half=bounds.getSize(new THREE.Vector3()).multiplyScalar(.5).addScalar(.02);
                        box={cx:center.x,cy:center.y,cz:center.z,hx:half.x,hy:half.y,hz:half.z};
                    }
                    parts.push({meshes:part.meshes,first:part.meshes[0],radius:radius+.02,box,safe:true,identity:false});
                }
                joints.set(role,parts);
            }
            const policy={
                begin(){
                    for(const k of Object.keys(metrics))metrics[k]=0;
                    for(const parts of joints.values())for(const p of parts){
                        updateJointWorld(p.first);
                        p.safe=Number.isFinite(p.radius)&&p.meshes.every(m=>{
                            if(!fastTransforms||m!==p.first)updateJointWorld(m);
                            return !m.castShadow&&m.matrixWorld.equals(p.first.matrixWorld);
                        });
                        // Exact identity only, no epsilon or approximate transform.
                        p.identity=fastTransforms&&p.first.matrixWorld.equals(identity);
                    }
                },
                status:()=>({...metrics}),
                visible(role,slot,frustum){
                    const parts=joints.get(role);
                    if(!parts?.length)return true;
                    for(const p of parts){
                        // Fail open if a future model has shadow casters,
                        // different object transforms, or invalid matrices.
                        if(!p.safe||slot>=p.first.instanceMatrix.count)return true;
                        p.first.getMatrixAt(slot,local);
                        let matrix;
                        if(p.identity){matrix=local;metrics.jointIdentityBypasses++;}
                        else{matrix=world.multiplyMatrices(p.first.matrixWorld,local);metrics.jointWorldMultiplies++;}
                        const e=matrix.elements;
                        if(!e.every(Number.isFinite))return true;
                        sphere.center.setFromMatrixPosition(matrix);
                        // Tighter conservative bound, including nonuniform scale and shear.
                        sphere.radius=p.radius*siegeAffineRadiusScale(e);
                        if(!Number.isFinite(sphere.radius))return true;
                        if(frustum.intersectsSphere(sphere)&&siegeJointBoxIntersects(frustum.planes,e,p.box))return true;
                    }
                    return false;
                }
            };
            return createMeadowArmyVisibility(THREE,visual,policy);
        }
        let siegeArmyVisibility=null,siegeArmyVisibilityOwner=null;
        let meadowArmyVisibility=null,meadowArmyVisibilityOwner=null;
        let meadowGrassDrawCompaction=null,meadowGrassDrawOwner=null;
        function renderActiveMap(){
            if(nativeSiegeMode&&meadowBattleVisual?.group.visible&&meadowBattleState){
                if(siegeArmyVisibilityOwner!==meadowBattleVisual){
                    siegeArmyVisibility=createSiegeArmyVisibility(THREE,meadowBattleVisual);
                    siegeArmyVisibilityOwner=meadowBattleVisual;
                }
                try{
                    siegeArmyVisibility.prepare(meadowBattleState,camera);
                    renderer.render(scene,camera);
                }finally{siegeArmyVisibility.restore();}
                return;
            }
            if(!meadowBattleMode||nativeSiegeMode||!meadowBattleVisual?.group.visible||!meadowBattleState){
                renderer.render(scene,camera);return;
            }
            if(meadowArmyVisibilityOwner!==meadowBattleVisual){
                meadowArmyVisibility=createMeadowArmyVisibility(THREE,meadowBattleVisual);
                meadowArmyVisibilityOwner=meadowBattleVisual;
            }
            let grass=null;
            if(meadowDenseGrass?.visible&&ktkMeshyGrassHero?.visible){
                cullGrassChunks(meadowDenseGrass,camera);
                if(meadowGrassDrawOwner!==meadowDenseGrass){
                    meadowGrassDrawCompaction=createGrassDrawCompaction(THREE,meadowDenseGrass);
                    meadowGrassDrawOwner=meadowDenseGrass;
                }
                grass=meadowGrassDrawCompaction;
            }
            try{
                if(grass)grass.prepare();
                try{
                    meadowArmyVisibility.prepare(meadowBattleState,camera);
                    renderer.render(scene,camera);
                }finally{meadowArmyVisibility.restore();}
            }finally{if(grass)grass.restore();}
        }
        window.ktkMeadowArmyVisibilityStatus=()=>meadowArmyVisibility?.status()??null;
        window.ktkMeadowGrassDrawStatus=()=>meadowGrassDrawCompaction?.status()??null;
        window.ktkSiegeArmyVisibilityStatus=()=>siegeArmyVisibility?.status()??null;
        // OPT14: bit-exact vertex indexing, never weld approximate coordinates
        // or different normals/UV seams. Preserve triangle order and all values.
        function indexExactArmyGeometry(THREE,geometry){
            const attrs=geometry.attributes;
            const keys=['position','normal','uv'];
            const n=attrs.position?.count??0;
            if(geometry.index||!n||n%3||geometry.groups.length||
                Object.keys(attrs).sort().join(',')!=='normal,position,uv'||
                Object.keys(geometry.morphAttributes).length||
                keys.some((k,i)=>attrs[k].isInterleavedBufferAttribute||
                    attrs[k].normalized||!(attrs[k].array instanceof Float32Array)||
                    attrs[k].count!==n||attrs[k].itemSize!==(i===2?2:3)))return null;
            const arrays=keys.map(k=>attrs[k].array);
            const bits=arrays.map(a=>new Uint32Array(a.buffer,a.byteOffset,a.length));
            const unique=new Map(),sources=[],index=new Uint32Array(n);
            for(let i=0;i<n;i++){
                const p=i*3,t=i*2;
                const key=[bits[0][p],bits[0][p+1],bits[0][p+2],
                    bits[1][p],bits[1][p+1],bits[1][p+2],bits[2][t],bits[2][t+1]].join(',');
                let slot=unique.get(key);
                if(slot===undefined){slot=sources.length;unique.set(key,slot);sources.push(i);}
                index[i]=slot;
            }
            const IndexType=sources.length<=65536?Uint16Array:Uint32Array;
            const before=arrays.reduce((sum,a)=>sum+a.byteLength,0);
            const after=sources.length*32+n*IndexType.BYTES_PER_ELEMENT;
            if(after>=before)return null;
            for(let k=0;k<keys.length;k++){
                const size=attrs[keys[k]].itemSize,dest=new Float32Array(sources.length*size);
                const destBits=new Uint32Array(dest.buffer);
                for(let i=0;i<sources.length;i++){
                    const p=sources[i]*size;
                    for(let j=0;j<size;j++)destBits[i*size+j]=bits[k][p+j];
                }
                geometry.setAttribute(keys[k],new THREE.BufferAttribute(dest,size));
            }
            geometry.setIndex(new THREE.BufferAttribute(new IndexType(index),1));
            // Existing bounds remain conservative; no source coordinate changed.
            return {beforeVertices:n,afterVertices:sources.length,beforeBytes:before,afterBytes:after};
        }
        function optimizeArmyVertexBuffers(THREE,visual){
            const visited=new Set();
            const stats={geometries:0,indexed:0,beforeVertices:0,afterVertices:0,beforeBytes:0,afterBytes:0};
            for(const role of Object.values(visual.roles))
                for(const part of Object.values(role.parts))
                    for(const mesh of part.meshes){
                        const g=mesh.geometry;
                        if(visited.has(g))continue;
                        visited.add(g);stats.geometries++;
                        const r=indexExactArmyGeometry(THREE,g);
                        if(!r)continue;
                        stats.indexed++;
                        for(const k of Object.keys(r))stats[k]+=r[k];
                    }
            visual.vertexBufferStats=stats;
            return stats;
        }
        window.ktkArmyVertexBufferStatus=()=>meadowBattleVisual?.vertexBufferStats??null;
        // OPT18: prepare only active Arena shader variants before the match clock.
        // The temporary scene references real geometry/materials; no draw,
        // no changes to production visibility, no disabling shader diagnostics.
        function prepareArenaShaderPrograms(THREE,renderer,scene,camera,now){
            const stats={state:'pending',candidates:0,lights:0,skipped:0,
                programsBefore:renderer.info.programs?.length??0,programsAfter:0,ms:0,error:null};
            const started=now();
            let stage=null;
            try{
                if(typeof renderer.compile!=='function'||renderer.getContext?.().isContextLost?.()){
                    stats.state='unavailable';return stats;
                }
                stage=new THREE.Scene();
                stage.fog=scene.fog;stage.environment=scene.environment;
                const seen=new Set();
                scene.traverseVisible(o=>{
                    if(!o.layers.test(camera.layers))return;
                    if(o.isLight){stage.add(o.clone(false));stats.lights++;return;}
                    if(!o.isMesh||!o.geometry||!o.material||o.isSkinnedMesh){
                        if(o.material)stats.skipped++;return;
                    }
                    for(const mat of (Array.isArray(o.material)?o.material:[o.material])){
                        if(!mat.visible)continue;
                        const key=[mat.uuid,o.geometry.uuid,!!o.isInstancedMesh,!!o.instanceColor].join(':');
                        if(seen.has(key))continue;
                        seen.add(key);
                        const proxy=o.isInstancedMesh?new THREE.InstancedMesh(o.geometry,mat,1):new THREE.Mesh(o.geometry,mat);
                        if(o.isInstancedMesh&&o.instanceColor)proxy.instanceColor=o.instanceColor;
                        proxy.layers.mask=o.layers.mask;
                        stage.add(proxy);stats.candidates++;
                    }
                });
                renderer.compile(stage,camera);
                stats.state='ready';
            }catch(error){
                // A warmup is optional; normal rendering remains authoritative.
                stats.state='fallback';stats.error=String(error);
            }finally{
                if(stage)stage.clear(); // Never dispose shared production resources.
                stats.programsAfter=renderer.info.programs?.length??0;
                stats.ms=Math.max(0,now()-started);
            }
            return stats;
        }
        let arenaShaderWarmupStatus={state:'not-started'};
        function prepareArenaShadersForRound(){
            arenaShaderWarmupStatus=(!meadowBattleMode&&!nativeSiegeMode&&arenaMap==='castle')
                ?prepareArenaShaderPrograms(THREE,renderer,scene,camera,()=>performance.now())
                :{state:'other-map'};
        }
        window.ktkArenaShaderWarmupStatus=()=>({...arenaShaderWarmupStatus});

        // OPT26: skip only inactive, explicitly registered map visual roots in
        // the renderer's scene matrix traversal. Never skip active-map objects
        // merely because they are outside the camera. No simulation/raycast changes.
        function createInactiveMapMatrixGate(THREE,scene,groups){
            const original=scene.updateMatrixWorld,registered=new Map(),protectedRoots=new Set();
            const totals={},last={},counts={};
            let depth=0,frames=0,skippedTotal=0;
            // Known light targets and camera/light trees keep normal matrix updates.
            const rootOf=o=>{while(o?.parent&&o.parent!==scene)o=o.parent;return o?.parent===scene?o:null;};
            scene.traverse(o=>{
                if(o.isLight||o.isCamera)protectedRoots.add(rootOf(o));
                if(o.isLight&&o.target)protectedRoots.add(rootOf(o.target));
            });
            for(const group of groups){
                totals[group.name]=0;last[group.name]=0;counts[group.name]=0;
                for(const root of group.roots){
                    if(!root||root.parent!==scene||protectedRoots.has(root)||registered.has(root))continue;
                    registered.set(root,group);counts[group.name]++;
                }
            }
            const supported=THREE.REVISION==='128'&&scene.parent===null;
            if(supported)scene.updateMatrixWorld=function(force){
                if(!depth||this!==scene||scene.parent!==null)return original.call(this,force);
                // Exact r128 Object3D root matrix update, followed by its normal
                // child traversal except the allowlisted inactive hidden roots.
                if(this.matrixAutoUpdate)this.updateMatrix();
                if(this.matrixWorldNeedsUpdate||force){
                    this.matrixWorld.copy(this.matrix);
                    this.matrixWorldNeedsUpdate=false;force=true;
                }
                const children=this.children;
                for(let i=0,n=children.length;i<n;i++){
                    const child=children[i],group=registered.get(child);
                    if(group&&child.visible===false&&group.inactive()){
                        skippedTotal++;totals[group.name]++;last[group.name]++;
                        continue;
                    }
                    child.updateMatrixWorld(force);
                }
            };
            return {
                begin(){if(depth++===0){frames++;for(const key in last)last[key]=0;}},
                end(){if(depth>0)depth--;},
                status(){return {supported,frames,skippedTotal,registered:{...counts},last:{...last},totals:{...totals},active:depth>0};}
            };
        }
        const inactiveMapMatrixGate=createInactiveMapMatrixGate(THREE,scene,[
            {name:'castle',roots:castleMapData.visuals,inactive:()=>arenaMap!=='castle'},
            {name:'meadow',roots:meadowMapData.visuals,inactive:()=>arenaMap!=='meadow'},
            {name:'siege',roots:[nativeSiegeParts],inactive:()=>!nativeSiegeCastleEnabled}
        ]);
        window.ktkInactiveMapMatrixStatus=()=>inactiveMapMatrixGate.status();

        function animate() {
            requestAnimationFrame(animate);
            const now = performance.now();
            const rawDt = (now - lastTime) / 1000;
            lastTime = now;
            // BUG09/10: bounded cleanup and frozen-frame rendering.
            if(damageNumberActive.length)expireDamageNumbers(now);
            const playing=isGameActive&&arenaMatch.phase==='playing';
            const hidden=false;
            if(!shouldRenderScene(idleSceneState,playing,hidden))return;
            if(playing){
                KTKRoundPerformance.record(performanceSamples,rawDt);
                fpsFrames++;fpsTimer+=Math.max(0,rawDt);
                if(fpsTimer>=.5){
                    document.getElementById('hud-fps').textContent=Math.round(fpsFrames/fpsTimer);
                    fpsFrames=0;fpsTimer=0;
                }
                runActiveFrame(rawDt,arenaMatch.remaining,
                    ()=>isGameActive&&arenaMatch.phase==='playing',
                    (sim,clock,wall)=>{
                        // Intentional hit-stop stays separate; unprocessed frame stalls never consume match time.
                        const hold=Math.min(Math.max(0,impactHoldSeconds),sim);
                        impactHoldSeconds=Math.max(0,impactHoldSeconds-clock);
                        KTKRoundPerformance.step(performanceSamples,wall,sim,sim-hold*.84);
                        updateGame(sim-hold*.84,clock);
                    });
                frameUiQueue.flush(renderSpeedLines,renderTeamHUD,renderLiveScoreboard,renderRadar);
            }
            inactiveMapMatrixGate.begin();
            try{
                updateActiveMeadowGrass();
                renderActiveMap();
                if(playing&&performanceSamples.firstFrameMs===null)
                    performanceSamples.firstFrameMs=performance.now()-performanceSamples.firstFrameStarted;
            }finally{inactiveMapMatrixGate.end();}
            acknowledgeSceneRender(idleSceneState);
        }

        // Perf report is computed only when inspected; no network logging.
        window.krunkerPerformanceReport = () =>
            ({...KTKRoundPerformance.snapshot(performanceSamples,renderer),
                currentRender:{quality:gameSettings.quality,pixelRatio:renderer.getPixelRatio(),
                    width:canvas.width,height:canvas.height,shadows:renderer.shadowMap.enabled}});
        // Read-only runtime snapshot for arena QA; no controls or game state changes.
        window.krunkerArenaStatus = () => ({
            mode: arenaMode,
            map: arenaMap,
            meadowBattleMode,
            meadowBattle: meadowBattleState ? ArenaArmyBattle.snapshot(meadowBattleState) : null,
            teamScores: ArenaTeams.scores(arenaMode,player,bots),
            matchPhase: arenaMatch.phase,
            matchRemaining: arenaMatch.remaining,
            matchDurationSeconds: arenaMatch.durationSeconds,
            liveScoreboardVisible: !liveScoreboardOverlay.classList.contains('hidden'),
            telemetry: ArenaTelemetry.snapshot(arenaTelemetry),
            matchResults: arenaMatch.result,
            matchStandings: ArenaMatch.leaderboard(player, bots),
            playerClassIdx: player.classIdx,
            playerClassName: CLASSES[player.classIdx].name,
            botCount: bots.length,
            bots: bots.map(b => ({ name: b.name, role: b.role, team: botTeam(b),
                weapon: b.weapon, hp: b.hp, dead: b.dead,
                remainingWaypoints: b.navPath.length, navigationStuckTime: b.navStuck,
                tacticalMode: b.tacticMode, meleeWindup: b.meleeWindup,
                guarding: b.guardTime > 0, guardParryTime: b.guardParryTime,
                walkBlend: b.motionState.weight, strikePoseTime: b.strikePoseTime,
                target: b.arenaTargetType === 'bot' && bots[b.arenaTargetId]
                    ? bots[b.arenaTargetId].name : b.arenaTargetType,
                arenaKills: b.arenaKills, arenaDeaths: b.arenaDeaths })),
            playerKills: player.kills,
            playerParries: player.parries,
            playerDeaths: player.deaths,
            playerTPSWalkBlend: player.tpsMotionState.weight,
            weaponSwingActive: !!activeWeaponSwing,
            lastWeaponSwingRaycasts,
            // Only sampled when inspected; doesn't add work to the game loop.
            visualWeaponTip: (player.classIdx < 2 && visualWeaponTipMarkers[player.classIdx])
                ? (() => {
                    const marker = visualWeaponTipMarkers[player.classIdx];
                    const world = marker.getWorldPosition(new THREE.Vector3());
                    const local = camera.worldToLocal(world);
                    return {x:local.x,y:local.y,z:local.z};
                })() : null
        });
        // Read-only A2 combat balance QA: computed only on explicit developer inspection.
        window.krunkerArenaBalanceReport = () => ArenaQAReport.summarize(window.krunkerArenaStatus());

        window.onload = function() {
            animate();
        };
    
