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
export { createMeadowArmyVisibility }; // KTK_MODULE_ONLY
