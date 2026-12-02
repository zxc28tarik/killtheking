        const nativeSiegeParts=new THREE.Group();
        nativeSiegeParts.name='AK_MAP_REAL_ORIGINAL_GAME_SIEGE_EQUIPMENT';
        nativeSiegeParts.visible=false;
        scene.add(nativeSiegeParts);
        const nativeSiegeStone=new THREE.MeshStandardMaterial({color:0x717881,roughness:.92});
        const nativeSiegeGateMat=new THREE.MeshStandardMaterial({color:0x64452e,roughness:.85});
        const nativeSiegeWood=new THREE.MeshStandardMaterial({color:0x785438,roughness:.85});
        const nativeSiegeMetal=new THREE.MeshStandardMaterial({color:0x45464c,metalness:.64,roughness:.46});
        const nativeSiegeShotMat=new THREE.MeshStandardMaterial({color:0x9e9992,roughness:.93});
        function nativeSiegeMesh(group,x,y,z,w,h,d,mat){
          const m=new THREE.Mesh(sharedStaticBoxGeometry(w,h,d),mat);
          m.position.set(x,y,z);m.castShadow=true;m.receiveShadow=true;group.add(m);return m;
        }
        function nativeSiegeAabb(x,y,z,w,h,d){return {
          minX:x-w/2,maxX:x+w/2,minY:y-h/2,maxY:y+h/2,
          minZ:z-d/2,maxZ:z+d/2};}
        const nativeSiegeSouthWallMeshes=[
          nativeSiegeMesh(nativeSiegeParts,-26,3.5,-42,36,7,5,nativeSiegeStone),
          nativeSiegeMesh(nativeSiegeParts,26,3.5,-42,36,7,5,nativeSiegeStone)
        ];
        const nativeSiegeGateMesh=nativeSiegeMesh(nativeSiegeParts,
          0,3.5,-42,16,7,5,nativeSiegeGateMat);
        const v19SiegeDressing=KTKBattlefieldVisualV19.dressSiegeGate(THREE,nativeSiegeParts,nativeSiegeGateMesh);
        // OPT12: capture only the known V19 decorative children, before V20 or any gameplay changes.
        const siegeV19GateDecor=new Set(nativeSiegeGateMesh.children);
        window.ktkSiegeVisualV19Status=()=>({...v19SiegeDressing,gateVisible:nativeSiegeGateMesh.visible,groupVisible:nativeSiegeParts.visible});
        // A forest and earth outside the original walled courtyard now
        // provide an actual visible attack approach, rather than empty void.
        const nativeSiegeApproach=new THREE.Mesh(new THREE.PlaneGeometry(102,100),
          new THREE.MeshStandardMaterial({color:0x56723a,roughness:.96}));
        nativeSiegeApproach.rotation.x=-Math.PI/2;
        nativeSiegeApproach.position.set(0,-.035,-82);
        nativeSiegeApproach.receiveShadow=true;nativeSiegeParts.add(nativeSiegeApproach);
        const nativeSiegeRam=new THREE.Group();nativeSiegeParts.add(nativeSiegeRam);
        for(const x of [-1.3,1.3]){
          nativeSiegeMesh(nativeSiegeRam,x,1.3,0,.35,.45,5.6,nativeSiegeWood);
          for(const z of [-2.0,2.0]){
            const wheel=new THREE.Mesh(new THREE.CylinderGeometry(.75,.75,.30,12),nativeSiegeWood);
            wheel.rotation.z=Math.PI/2;wheel.position.set(x,.8,z);nativeSiegeRam.add(wheel);
          }
        }
        nativeSiegeMesh(nativeSiegeRam,0,2.4,0,3.6,.35,5.5,nativeSiegeMetal);
        nativeSiegeMesh(nativeSiegeRam,0,1.8,1.8,.62,.65,2.5,nativeSiegeWood);
        nativeSiegeMesh(nativeSiegeRam,0,1.8,3.1,.85,.80,.6,nativeSiegeMetal);
        const nativeSiegeCatapult=new THREE.Group();nativeSiegeCatapult.position.set(-22,0,-70);
        nativeSiegeParts.add(nativeSiegeCatapult);
        for(const x of [-1.7,1.7]){
          nativeSiegeMesh(nativeSiegeCatapult,x,1.5,0,.38,.4,5,nativeSiegeWood);
          for(const z of [-1.8,1.8]){
            const wheel=new THREE.Mesh(new THREE.CylinderGeometry(.68,.68,.28,12),nativeSiegeWood);
            wheel.position.set(x,.75,z);wheel.rotation.z=Math.PI/2;nativeSiegeCatapult.add(wheel);
          }
        }
        const nativeSiegeArm=nativeSiegeMesh(nativeSiegeCatapult,0,3,1,
          .4,.48,5.5,nativeSiegeWood);
        nativeSiegeMesh(nativeSiegeCatapult,0,1.9,0,3.8,.4,4.8,nativeSiegeMetal);
        // AK-NATIVE-03: two WORLD-space AABBs belong to the existing game
        // collision/nav environment; there is no new FPS or army engine.
        const nativeSiegeRamCollision=nativeSiegeAabb(0,1.55,-63,4.0,3.1,6.0);
        const nativeSiegeCatapultCollision=nativeSiegeAabb(-22,1.65,-70,4.4,3.3,5.5);
        const nativeSiegeStoneMesh=new THREE.Mesh(new THREE.SphereGeometry(.44,10,8),nativeSiegeShotMat);
        nativeSiegeStoneMesh.visible=false;nativeSiegeParts.add(nativeSiegeStoneMesh);
        // AK-NATIVE-06: defender AI uses an authentic original-G5.4 exterior flank
        // and can still contest a surviving tower AFTER the central gate falls.
        // AK-NATIVE-04: a genuine mobile tower in THIS ORIGINAL FPS game.
        // The original G5.4 sword squad supplies its real existing crew and
        // a bounded number of real living men climb a continuously sampled path.
        // AK-NATIVE-05: independent timber material. A tower hit must not
        // repaint the original ram, catapult or any original map assets.
        const nativeSiegeTowerWood=new THREE.MeshStandardMaterial({
          color:0x785438,roughness:.85});
        const nativeSiegeTower=new THREE.Group();nativeSiegeTower.position.set(28,0,-62);
        nativeSiegeParts.add(nativeSiegeTower);
        for(const x of [-2,2])for(const z of [-2,2]){
          nativeSiegeMesh(nativeSiegeTower,x,4,z,.40,8,.40,nativeSiegeTowerWood);
          const wheel=new THREE.Mesh(new THREE.CylinderGeometry(.7,.7,.28,12),nativeSiegeTowerWood);
          wheel.position.set(x*.94,.78,z*.94);wheel.rotation.z=Math.PI/2;
          nativeSiegeTower.add(wheel);
        }
        for(const y of [1,3,5,7]){
          nativeSiegeMesh(nativeSiegeTower,0,y,-2,4.3,.25,.35,nativeSiegeTowerWood);
          nativeSiegeMesh(nativeSiegeTower,0,y,2,4.3,.25,.35,nativeSiegeTowerWood);
        }
        nativeSiegeMesh(nativeSiegeTower,0,8.1,0,4.6,.35,4.8,nativeSiegeTowerWood);
        // Visible interior stepped ramp at the exact positions the original
        // fighters and player are physically raised to (no instant jump).
        for(let i=0;i<12;i++){
          const f=(i+.5)/12;
          nativeSiegeMesh(nativeSiegeTower,0,8.05*f,-3.8+7.7*f,
            3.55,.2,.68,nativeSiegeTowerWood);
        }
        const nativeSiegeTowerBridge=new THREE.Group();
        nativeSiegeTower.add(nativeSiegeTowerBridge);
        nativeSiegeMesh(nativeSiegeTowerBridge,0,8.06,7.4,3.7,.33,10.3,nativeSiegeTowerWood);
        for(const x of [-1.85,1.85])
          nativeSiegeMesh(nativeSiegeTowerBridge,x,8.62,7.4,.13,1.05,10.3,nativeSiegeMetal);
        nativeSiegeTowerBridge.visible=false;
        // OPT10: snapshot the original rigid box parts BEFORE V20 adds skin.
        // The independent throwing arm is intentionally excluded.
        const nativeSiegeRigidParts=[
          {root:nativeSiegeRam,allow:new Set(nativeSiegeRam.children.filter(
            m=>m.isMesh&&m.geometry?.type==='BoxGeometry'))},
          {root:nativeSiegeCatapult,allow:new Set(nativeSiegeCatapult.children.filter(
            m=>m.isMesh&&m!==nativeSiegeArm&&m.geometry?.type==='BoxGeometry'))},
          {root:nativeSiegeTower,allow:new Set(nativeSiegeTower.children.filter(
            m=>m.isMesh&&m.geometry?.type==='BoxGeometry'))},
          {root:nativeSiegeTowerBridge,allow:new Set(nativeSiegeTowerBridge.children.filter(
            m=>m.isMesh&&m.geometry?.type==='BoxGeometry'))}
        ];
        // Narrow side beams are genuine physical collision, while the center
        // lane remains passable on foot. Dynamic native G5.4 and player cover.
        const v20SiegeSkin=KTKNativeSiegeVisualV20.install(THREE,document,nativeSiegeParts,{stone:nativeSiegeStone,gateMat:nativeSiegeGateMat,wood:nativeSiegeWood,towerWood:nativeSiegeTowerWood,approach:nativeSiegeApproach,ram:nativeSiegeRam,catapult:nativeSiegeCatapult,catapultArm:nativeSiegeArm,tower:nativeSiegeTower,bridge:nativeSiegeTowerBridge,gate:nativeSiegeGateMesh});
        window.ktkSiegeVisualV20Status=()=>({installed:v20SiegeSkin.installed,textureMaps:v20SiegeSkin.textureMaps,originalRamRoofReskinned:v20SiegeSkin.originalRamRoofReskinned,guardWallStoneCladding:v20SiegeSkin.guardWallStoneCladding,wallTrimCount:v20SiegeSkin.wallTrimCount,gateTrimCount:v20SiegeSkin.gateTrimCount,ramTrimCount:v20SiegeSkin.ramTrimCount,catapultTrimCount:v20SiegeSkin.catapultTrimCount,towerTrimCount:v20SiegeSkin.towerTrimCount,groundWheelTracks:v20SiegeSkin.groundWheelTracks,noColliders:v20SiegeSkin.noColliders,noProjectileTargets:v20SiegeSkin.noProjectileTargets,originalBattleEngine:v20SiegeSkin.originalBattleEngine,realGateVisible:v20SiegeSkin.authenticGateMesh.visible,realBridgeVisible:v20SiegeSkin.authenticTower.children.includes(nativeSiegeTowerBridge)&&nativeSiegeTowerBridge.visible,ramVisualCount:v20SiegeSkin.authenticRam.children.length,catapultArmVisualCount:v20SiegeSkin.authenticCatapultArm.children.length,towerVisualCount:v20SiegeSkin.authenticTower.children.length});
        const nativeSiegeTowerCollisions=[
          nativeSiegeAabb(25.9,3.8,-62,.42,7.6,8),
          nativeSiegeAabb(30.1,3.8,-62,.42,7.6,8)
        ];
        const nativeSiegeTowerRamps=[
          {minX:26.25,maxX:29.75,minZ:-54.5,maxZ:-46.4,
            startY:0,endY:8.05,dir:'S'},
          {minX:26.25,maxX:29.75,minZ:-46.4,maxZ:-37.6,
            startY:8.05,endY:8.05,dir:'S'},
          {minX:26.25,maxX:29.75,minZ:-37.6,maxZ:-28.5,
            startY:8.05,endY:0,dir:'S'}
        ];
        // The existing FFA/Meadow/G5.4 sources retain their own original castle geometry.
        let nativeSiegeCastleEnabled=false;
        const nativeSiegeWallBoxes=[
          nativeSiegeAabb(-26,3.5,-42,36,7,5),
          nativeSiegeAabb(26,3.5,-42,36,7,5)
        ];
        // Real siege-only world geometry, not another FPS or gameplay mode.
        const nativeSiegeExpansionV25=KTKSiegeExpansionV25.install(
          THREE,document,nativeSiegeParts,nativeSiegeMesh,nativeSiegeAabb,
          {stone:nativeSiegeStone,wood:nativeSiegeWood,gate:nativeSiegeGateMat});
        nativeSiegeWallBoxes.push(...nativeSiegeExpansionV25.wallBoxes);
        // AK26 layered physical fortification — same original siege actor
        // collision, world raycast, and G5.4 squad navigation authority.
        const nativeSiegeDefenseV26=KTKSiegeFortificationV26.install(
          THREE,nativeSiegeParts,nativeSiegeMesh,nativeSiegeAabb,
          {stone:nativeSiegeStone,wood:nativeSiegeWood});
        nativeSiegeWallBoxes.push(...nativeSiegeDefenseV26.wallBoxes);
        // AK31: real interior/casemate collision, projectile cover and navigation.
        const nativeSiegeInteriorV31=KTKSiegeInteriorV31.install(
          THREE,nativeSiegeParts,nativeSiegeMesh,nativeSiegeAabb,
          {stone:nativeSiegeStone,wood:nativeSiegeWood});
        nativeSiegeWallBoxes.push(...nativeSiegeInteriorV31.wallBoxes);
        // OPT-06 KU2: draw-only regional batching of the three IMMOBILE
        // fortress expansions. Never touch the animated gate, ram, tower,
        // catapult, actor models or any of their original game colliders.
        function batchSiegeStaticVisuals(THREE,sections,cellSize=48){
            const groups=new Map(),proxies=new Map();
            const stats={sections:sections.length,eligible:0,originals:0,batches:0,
                avoidedDraws:0,shadowDrawsAvoided:0};
            for(let k=0;k<sections.length;k++){
                const section=sections[k];
                const root=section.root||section;
                const allow=section.allow||null;
                for(const m of root.children){
                    if(allow&&!allow.has(m))continue;
                    if(!m.isMesh||m.isInstancedMesh||m.children.length||
                        !m.visible||!m.material||Array.isArray(m.material)||
                        !m.material.visible||m.material.transparent||!m.material.depthWrite||
                        m.material.alphaTest>0||m.customDepthMaterial||m.customDistanceMaterial||
                        m.geometry?.type!=='BoxGeometry'||
                        Object.keys(m.geometry.attributes).sort().join(',')!=='normal,position,uv')continue;
                    stats.eligible++;
                    const key=[k,m.material.uuid,m.castShadow,m.receiveShadow,m.renderOrder,
                        m.layers.mask,Math.floor(m.position.x/cellSize),
                        Math.floor(m.position.z/cellSize)].join('|');
                    if(!groups.has(key))groups.set(key,{root,meshes:[]});
                    groups.get(key).meshes.push(m);
                }
            }
            for(const {root,meshes} of groups.values()){
                if(meshes.length<2)continue;
                const first=meshes[0],positions=[],normals=[],uvs=[];
                for(const m of meshes){
                    m.updateMatrix();
                    const copy=m.geometry.index?m.geometry.toNonIndexed():m.geometry.clone();
                    copy.applyMatrix4(m.matrix); // original geometry stays immutable for raycasts
                    const p=copy.attributes.position,n=copy.attributes.normal,t=copy.attributes.uv;
                    for(let i=0;i<p.count;i++){
                        positions.push(p.getX(i),p.getY(i),p.getZ(i));
                        normals.push(n.getX(i),n.getY(i),n.getZ(i));
                        uvs.push(t.getX(i),t.getY(i));
                    }
                    copy.dispose();
                }
                const geometry=new THREE.BufferGeometry();
                geometry.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));
                geometry.setAttribute('normal',new THREE.Float32BufferAttribute(normals,3));
                geometry.setAttribute('uv',new THREE.Float32BufferAttribute(uvs,2));
                geometry.computeBoundingSphere();geometry.computeBoundingBox();
                const batch=new THREE.Mesh(geometry,first.material);
                batch.name='OPT06 static siege regional visual';
                batch.castShadow=first.castShadow;batch.receiveShadow=first.receiveShadow;
                batch.renderOrder=first.renderOrder;batch.layers.mask=first.layers.mask;
                batch.matrixAutoUpdate=false;batch.updateMatrix();
                root.add(batch);
                for(const m of meshes){
                    // Keep exact original object and geometry for actor/projectile
                    // raycast identity and source visibility. Only GPU draw is moved.
                    const side=m.material.side;
                    if(!proxies.has(side))
                        proxies.set(side,new THREE.MeshBasicMaterial({side,visible:false}));
                    m.material=proxies.get(side);
                    m.castShadow=false;
                    m.matrixAutoUpdate=false;
                }
                stats.originals+=meshes.length;stats.batches++;
                stats.avoidedDraws+=meshes.length-1;
                if(batch.castShadow)stats.shadowDrawsAvoided+=meshes.length-1;
            }
            return stats;
        }
        const siegeStaticBatchStats=batchSiegeStaticVisuals(THREE,[
            nativeSiegeExpansionV25.root,nativeSiegeDefenseV26.root,nativeSiegeInteriorV31.root
        ]);
        window.ktkSiegeStaticBatchStatus=()=>({...siegeStaticBatchStats});
        // OPT10: parent-local rigid siege batches preserve mobile equipment movement,
        // original physical meshes, original shading and independent arm animation.
        const siegeRigidBatchStats=batchSiegeStaticVisuals(THREE,nativeSiegeRigidParts,12);
        window.ktkSiegeRigidBatchStatus=()=>({...siegeRigidBatchStats});
        // OPT12: reuse the tested local-space batcher for explicitly cosmetic
        // V19/V20 boxes. Every parent retains its own motion/visibility authority.
        // No original native solid, rotating arm itself, wheel, banner or rut is selected.
        function batchSiegeCosmeticBoxes(THREE,roots,v19GateDecor){
            const sections=roots.map(root=>({
                root,allow:new Set(root.children.filter(m=>
                    m.name==='KTK_VIS20_COSMETIC_NO_COLLIDER'||v19GateDecor.has(m)))
            }));
            const originals=new Set(roots.flatMap(root=>root.children.slice()));
            const stats=batchSiegeStaticVisuals(THREE,sections,24);
            for(const root of roots)for(const child of root.children){
                if(!originals.has(child)&&child.name==='OPT06 static siege regional visual'){
                    child.name='OPT12 siege cosmetic regional visual';
                    // No new projectile or recursive raycast target. Source meshes
                    // retain their exact object identities and original side flags.
                    child.raycast=()=>{};
                }
            }
            return stats;
        }
        const siegeCosmeticBatchStats=batchSiegeCosmeticBoxes(THREE,[
            nativeSiegeParts,nativeSiegeGateMesh,nativeSiegeRam,
            nativeSiegeCatapult,nativeSiegeTower,nativeSiegeArm
        ],siegeV19GateDecor);
        window.ktkSiegeCosmeticBatchStatus=()=>({...siegeCosmeticBatchStats});
