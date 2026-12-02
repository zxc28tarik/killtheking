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
