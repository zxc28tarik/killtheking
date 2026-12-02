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
export { createGrassDrawCompaction }; // KTK_MODULE_ONLY
