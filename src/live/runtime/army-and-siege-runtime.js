        // ============================================================================
        // 7. DISTINCT AI MEDIEVAL BOTS v2.0 (Knights, Pikemen, Tower Archers, Musketeers)
        // ============================================================================
        const BOT_PROFILES = [
            { name: 'Şövalye_34', role: 'knight', weapon: 'Kılıç & Kalkan', color: 0xb91c1c, range: 3.9, speed: 9.8, damage: 20, preferWall: false },
            { name: 'Ahmet_1600', role: 'musket', weapon: 'Tüfek', color: 0x78350f, range: 34.0, speed: 7.4, damage: 90, preferWall: true },
            { name: 'Mızraklı_Kurt', role: 'pikeman', weapon: 'Kargı', color: 0x1d4ed8, range: 5.8, speed: 10.4, damage: 35, preferWall: false },
            { name: 'Okçu_Reis', role: 'archer', weapon: 'Uzun Yay', color: 0x15803d, range: 32.0, speed: 8.2, damage: 23, preferWall: true },
            { name: 'Kara_Şövalye', role: 'knight', weapon: 'Çelik Kılıç', color: 0x374151, range: 3.9, speed: 9.5, damage: 20, preferWall: false },
            { name: 'Yeniçeri_Ali', role: 'musket', weapon: 'Tüfek', color: 0x991b1b, range: 30.0, speed: 7.8, damage: 90, preferWall: false }
        ];

        const COURTYARD_SPAWNS = [
            new THREE.Vector3(-24, 2, -20),
            new THREE.Vector3(24, 2, -20),
            new THREE.Vector3(-25, 2, 20),
            new THREE.Vector3(25, 2, 20),
            new THREE.Vector3(0, 2, -16)
        ];

        const RAMPART_SPAWNS = [
            new THREE.Vector3(-39, 9, -10),
            new THREE.Vector3(39, 9, 10),
            new THREE.Vector3(0, 9, 40),
            new THREE.Vector3(-18, 9, -40),
            new THREE.Vector3(18, 9, -40)
        ];

        // A* grid built once from the castle's existing collision geometry and ramps.
        let navigator = ArenaNavigation.createNavigator(
            colliders, ramps, castleMapData.navigation);
        function switchArenaMap(map) {
            if(!['castle','meadow'].includes(map))throw Error('Invalid arena map');
            if(map===arenaMap)return;
            invalidateIdleScene();
            const selected=map==='castle'?castleMapData:meadowMapData;
            for(const [active,items] of [
                [colliders,selected.colliders],[ramps,selected.ramps],
                [worldMeshes,selected.worldMeshes],[torches,selected.torches],
                [jumpPads,selected.jumpPads],[barrels,selected.barrels]
            ]){active.length=0;active.push(...items);}
            castleMapData.visuals.forEach(obj=>{obj.visible=map==='castle';});
            meadowMapData.visuals.forEach(obj=>{obj.visible=map==='meadow';});
            scene.fog.density=map==='meadow'?.00065:.0046;
            scene.fog.color.setHex(map==='meadow'?0xb9b7a3:0xd9824c);
            skyClouds.forEach(c=>{c.mesh.visible=map==='castle';});
            window.ktkMeadowSkyVisualStatus=()=>({skyRadius:240*skyDomeMesh.scale.x,meadowHalf:meadowSpec.half,mode:arenaMap,visibleClouds:skyClouds.filter(c=>c.mesh.visible).length});
            scene.background.setHex(map==='meadow'?0xb9c5b6:0xd97736);
            // A map toggle must not revive a destroyed barrel or show stale labels.
            syncBarrelVisibility(castleMapData,meadowMapData,map);
            // Build a fresh A* graph against the selected map's actual solids.
            // Old navigator instances must not retain the shared mutable arrays.
            navigator=ArenaNavigation.createNavigator(colliders,ramps,selected.navigation);
            arenaMap=map;
            window.__ktkMeadowLightActive=map==='meadow';
            window.setAtmosphere(currentAtmosphereIdx);
            // New ~1697-unit meadow requires enough draw distance for its edges.
            // The original castle retains its 350-unit camera clip.
            camera.far=map==='meadow'?2400:350;
            camera.updateProjectionMatrix();
            // Scale atmosphere, not sun or physical map geometry.
            if(skyDomeMesh) skyDomeMesh.scale.setScalar(
                map==='meadow'?Math.max(8,meadowSpec.half/90):1);
            activeArenaFogMultiplier=map==='meadow'?.12:1;
            scene.fog.density=ATMOSPHERES[currentAtmosphereIdx].fogDensity*
                activeArenaFogMultiplier;
            // OPT26: reactivated map matrices must be current even before the
            // first rendered frame (e.g. immediate raycasts and spawn checks).
            scene.updateMatrixWorld(true);
        }

        // AK-MAP-01 — SIEGE IS A MAP VARIANT OF THE ORIGINAL G5.4 / KRUNKER ENGINE.
        // No separate FPS camera, no different weapon models, no alternate combat simulator.
        const nativeSiegeOriginalSouthVisual=castleMapData.visuals.find(m=>m.isMesh&&
          Math.abs(m.position.x)<.01&&Math.abs(m.position.z+42)<.01&&
          m.geometry?.parameters?.width===88&&m.geometry?.parameters?.height===7);
        const nativeSiegeOriginalSouthCollider=castleMapData.colliders.find(b=>
          Math.abs(b.minX+44)<.01&&Math.abs(b.maxX-44)<.01&&
          Math.abs(b.minZ+44.5)<.01&&Math.abs(b.maxZ+39.5)<.01);
        if(!nativeSiegeOriginalSouthVisual||!nativeSiegeOriginalSouthCollider)
          throw Error('Cannot locate original G5.4 castle south wall for siege map variant');
        // Inner keep gets a genuine 16m north postern only in siege.
        const nativeSiegeOriginalNorthVisual=castleMapData.visuals.find(m=>m.isMesh&&
          Math.abs(m.position.x)<.01&&Math.abs(m.position.z-42)<.01&&
          m.geometry?.parameters?.width===88&&m.geometry?.parameters?.height===7);
        const nativeSiegeOriginalNorthCollider=castleMapData.colliders.find(b=>
          Math.abs(b.minX+44)<.01&&Math.abs(b.maxX-44)<.01&&
          Math.abs(b.minZ-39.5)<.01&&Math.abs(b.maxZ-44.5)<.01);
        if(!nativeSiegeOriginalNorthVisual||!nativeSiegeOriginalNorthCollider)
          throw Error('AK25: G5.4 inner keep north wall not found');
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
        let nativeSiegeDefenseSpawnIntrusions=null;
        // AK27: this is a siege-specific commander over ORIGINAL red G5.4
        // captains, never a separate battle, soldier pool or combat model.
        let nativeSiegeDoctrineV27=null;
        // AK28 real collision-aware passage audit and bounded G5.4 AI
        // route recovery. No new actor, no alternative movement engine.
        let nativeSiegeRouteWatchV28=null;
        window.ktkSiegeRouteWatchStatus=()=>({
          ...KTKSiegeRouteWatchV28.status(nativeSiegeRouteWatchV28),
          active:!!nativeSiegeMode&&!!meadowBattleState,
          originalThreeMaps:true
        });
        window.ktkSiegeDefenderDoctrineStatus=()=>({
          ...KTKSiegeDefenderDoctrineV27.status(nativeSiegeDoctrineV27),
          active:!!nativeSiegeMode&&!!meadowBattleState,
          sameG54Army:true,
          defenderTeam:'red',
          attackerTeam:'blue'
        });
        window.ktkSiegeFortificationStatus=()=>({
          installed:true,
          activated:nativeSiegeCastleEnabled,
          realDefensiveLayers:nativeSiegeDefenseV26.defensiveLayers,
          realCollisionBoxes:nativeSiegeDefenseV26.solidDefenseCount,
          frontBastions:nativeSiegeDefenseV26.frontBastions,
          spawnIntrusions:nativeSiegeDefenseSpawnIntrusions,
          antiRushObstacles:nativeSiegeDefenseV26.antiRushObstacles,
          secondLineBlocks:nativeSiegeDefenseV26.secondLineBlocks,
          entranceChokeWidth:nativeSiegeDefenseV26.gateChokeWidth,
          backRetreatPassageWidth:nativeSiegeDefenseV26.retreatOpeningWidth,
          activeProjectileCover:nativeSiegeCastleEnabled&&
            nativeSiegeDefenseV26.solidMeshes.every(m=>worldMeshes.includes(m)),
          realG54PlayerBotCollisions:true,
          defenderRearBowReserve:meadowBattleState?.soldiers.filter(u=>
            u.team==='red'&&u.type==='bow'&&u.alive&&u.z>=69).length||0,
          noAdditionalSoldiers:true,noSecondGame:true,
          corridors:{
            ram:KTKSiegeFortificationV26.pathClear([{x:0,z:-90},{x:0,z:-70},{x:0,z:-49}]),
            tower:KTKSiegeFortificationV26.pathClear([{x:28,z:-80},{x:28,z:-58},{x:28,z:-43}]),
            catapult:KTKSiegeFortificationV26.pathClear([{x:-22,z:-82},{x:-22,z:-67}]),
            westBreach:KTKSiegeFortificationV26.pathClear([{x:-19,z:-24},{x:-19,z:-9},{x:-19,z:12}]),
            eastBreach:KTKSiegeFortificationV26.pathClear([{x:19,z:-24},{x:19,z:-9},{x:19,z:12}]),
            innerPostern:KTKSiegeFortificationV26.pathClear([{x:0,z:46},{x:0,z:62},{x:0,z:83}])
          }
        });
        window.ktkSiegeInteriorStatus=()=>({
          installed:true,activated:nativeSiegeCastleEnabled,
          collisionBlocks:nativeSiegeInteriorV31.realCollisionBoxes,
          wallPosts:nativeSiegeInteriorV31.realWallStations,
          openGuardroomWalls:nativeSiegeInteriorV31.openGuardroomWalls,
          physicalProjectileCover:nativeSiegeCastleEnabled&&
            nativeSiegeInteriorV31.solidMeshes.every(m=>worldMeshes.includes(m)),
          sameG54Army:true,gateHpUnchanged:true,
          corridors:{westBreach:KTKSiegeInteriorV31.pathClear([{x:-19,z:-24},{x:-19,z:12}]),
            eastBreach:KTKSiegeInteriorV31.pathClear([{x:19,z:-24},{x:19,z:12}]),
            postern:KTKSiegeInteriorV31.pathClear([{x:0,z:50},{x:0,z:83}]),
            rear:KTKSiegeInteriorV31.pathClear([{x:0,z:104},{x:0,z:130},{x:0,z:170}])}
        });
        let nativeSiegeDeploymentEvidence=null;
        window.ktkSiegeExpandedMapStatus=()=>({
          castleWidth:nativeSiegeExpansionV25.castleWidth,
          castleDepth:nativeSiegeExpansionV25.castleDepth,
          fieldSide:nativeSiegeExpansionV25.fieldSide,
          castleAreaFactor:nativeSiegeExpansionV25.castleAreaFactor,
          mapAreaFactor:nativeSiegeExpansionV25.mapAreaFactor,
          fortressSolidCount:nativeSiegeExpansionV25.staticSolidCount,
          forestTrees:nativeSiegeExpansionV25.forestTrees,
          northPosternWidth:nativeSiegeExpansionV25.posternWidth,
          activated:nativeSiegeCastleEnabled,
          originalThreeMapRuntime:true,
          deployment:nativeSiegeDeploymentEvidence});
        // Siege approach -110..110 uses original A* / swept player collision
        // with proper y=0 outside. The unrelated original castle map retains
        // its exact historical grid / rampart heights.
        const nativeSiegeNavigation={...castleMapData.navigation,
          min:-312,max:312,step:5,upperEdge:1000,upperLevel:0};
        const nativeSiegeGateBox=nativeSiegeAabb(0,3.5,-42,16,7,5);
        let nativeSiegeGateOpen=false;
        function nativeSiegeCastleGeometry(enabled){
          if(!enabled&&nativeSiegeCastleEnabled===false)return;
          invalidateIdleScene();
          nativeSiegeCastleEnabled=enabled;
          nativeSiegeParts.visible=enabled;
          nativeSiegeOriginalSouthVisual.visible=!enabled;
          nativeSiegeOriginalNorthVisual.visible=!enabled;
          const source=castleMapData.colliders;
          const originalIdx=source.indexOf(nativeSiegeOriginalSouthCollider);
          const northIdx=source.indexOf(nativeSiegeOriginalNorthCollider);
          const siegeWorld=castleMapData.worldMeshes;
          const removeSiegeMesh=m=>{const i=siegeWorld.indexOf(m);if(i>=0)siegeWorld.splice(i,1);};
          const syncSiegeGateRaycast=()=>{
            removeSiegeMesh(nativeSiegeGateMesh);
            if(enabled&&!nativeSiegeGateOpen)siegeWorld.push(nativeSiegeGateMesh);
          };
          if(enabled){
            if(originalIdx>=0)source.splice(originalIdx,1);
            const currentNorthIdx=source.indexOf(nativeSiegeOriginalNorthCollider);
            if(currentNorthIdx>=0)source.splice(currentNorthIdx,1);
            removeSiegeMesh(nativeSiegeOriginalSouthVisual);
            removeSiegeMesh(nativeSiegeOriginalNorthVisual);
            for(const m of nativeSiegeSouthWallMeshes)if(!siegeWorld.includes(m))siegeWorld.push(m);
            for(const m of [...nativeSiegeExpansionV25.solidMeshes,
                            ...nativeSiegeDefenseV26.solidMeshes,
                            ...nativeSiegeInteriorV31.solidMeshes])
              if(!siegeWorld.includes(m))siegeWorld.push(m);
            for(const b of [...nativeSiegeWallBoxes,nativeSiegeGateBox,
                nativeSiegeRamCollision,nativeSiegeCatapultCollision,
                ...nativeSiegeTowerCollisions])
              if(!source.includes(b)&&(!nativeSiegeGateOpen||b!==nativeSiegeGateBox))source.push(b);
          }else{
            for(const m of [...nativeSiegeExpansionV25.solidMeshes,
                            ...nativeSiegeDefenseV26.solidMeshes,
                            ...nativeSiegeInteriorV31.solidMeshes]){
              const j=siegeWorld.indexOf(m);if(j>=0)siegeWorld.splice(j,1);
            }
            for(const m of nativeSiegeSouthWallMeshes)removeSiegeMesh(m);
            if(!siegeWorld.includes(nativeSiegeOriginalSouthVisual))
              siegeWorld.push(nativeSiegeOriginalSouthVisual);
            if(!siegeWorld.includes(nativeSiegeOriginalNorthVisual))
              siegeWorld.push(nativeSiegeOriginalNorthVisual);
            for(const b of [...nativeSiegeWallBoxes,nativeSiegeGateBox,
                nativeSiegeRamCollision,nativeSiegeCatapultCollision,
                ...nativeSiegeTowerCollisions]){
              const i=source.indexOf(b);if(i>=0)source.splice(i,1);
            }
            for(const r of nativeSiegeTowerRamps){
              const i=castleMapData.ramps.indexOf(r);
              if(i>=0)castleMapData.ramps.splice(i,1);
              const j=ramps.indexOf(r);if(j>=0)ramps.splice(j,1);
            }
            if(originalIdx<0&&!source.includes(nativeSiegeOriginalSouthCollider))
              source.push(nativeSiegeOriginalSouthCollider);
            if(!source.includes(nativeSiegeOriginalNorthCollider))
              source.push(nativeSiegeOriginalNorthCollider);
          }
          syncSiegeGateRaycast();
          // Both player movement and AI routes use the SAME active collision set.
          if(arenaMap==='castle'){
            colliders.length=0;colliders.push(...source);
            worldMeshes.length=0;worldMeshes.push(...siegeWorld);
            camera.far=enabled?950:350;camera.updateProjectionMatrix();
            scene.fog.density=enabled?.00105:
              ATMOSPHERES[currentAtmosphereIdx].fogDensity*activeArenaFogMultiplier;
            navigator=ArenaNavigation.createNavigator(colliders,ramps,
              enabled?nativeSiegeNavigation:castleMapData.navigation);
          }
          nativeSiegeGateMesh.visible=enabled&&!nativeSiegeGateOpen;
          if(enabled)nativeSiegeParts.updateWorldMatrix(true,true);
        }
        function nativeSiegeNativeBoxes(){
          // Ground-plane G5.4 should not treat a walkable high parapet as a full wall.
          // The moving siege ram is an obstacle for the human FPS and authentic
          // native G5.4 world routing, not an intangible decorative mesh.
          return castleMapData.colliders.filter(b=>b.minY<2.65&&b.maxY>.1&&
            b.minX>-312&&b.maxX<312&&b.minZ>-312&&b.maxZ<312)
            .map(b=>({x:(b.minX+b.maxX)/2,y:(b.minY+b.maxY)/2,
              z:(b.minZ+b.maxZ)/2,w:b.maxX-b.minX,
              h:b.maxY-b.minY,d:b.maxZ-b.minZ,solid:true}));
        }
        function nativeSiegeDeployOriginalG54(state){
          if(state.soldiers.length!==140||state.squads.length!==8)
            throw Error('Siege needs original real 140 G5.4 soldiers / 8 squads');
          const xByRole={musket:-24,pike:-8,bow:8,sword:24};
          const zByRole={musket:-73,pike:-67,bow:-83,sword:-61};
          for(const squad of state.squads){
            // The ORIGINAL red G5.4 musket squad guards the SOUTH-EAST
            // outside flank at native spawn time. The former west post at
            // (-38,-49.5) overlapped the authentic castle corner tower for
            // three genuine G5.4 soldiers and suppressed equipment fire.
            // Four native battle seeds (1600,42,777,2026) confirmed this
            // legal east-side post improves survival and genuine counterfire.
            // No invented posts, invulnerability or late teleport.
            // A limited subset may spend an EXISTING 15s native musket shot
            // countering equipment instead of shooting soldiers.
            // Genuine defenders INSIDE, attackers OUTSIDE, same G5.4 actors.
            const tx=squad.team==='blue'&&squad.type==='bow'?-22:xByRole[squad.type];
            const tz=squad.team==='blue'?zByRole[squad.type]:
              // AK26 rear archers are real living G5.4 reserve BEHIND the
              // 24m gap in the physical second defensive line at z=62.
              // Attacking units must now clear that reserve before courtyard capture.
              ({musket:-31,pike:14,bow:84,sword:4})[squad.type];
            const oldX=squad.x,oldZ=squad.z;
            for(const u of state.soldiers){
              if(u.squadId!==squad.id)continue;
              u.x=Math.max(-43,Math.min(43,tx+(u.x-oldX)*.38));
              // Never start a real defender inside the south stone or corner tower.
              const deployedZ=tz+(u.z-oldZ)*.30;
              // The whole soldier formation clears the physical front wall.
              u.z=squad.team==='red'?Math.max(-36,deployedZ):Math.min(-54,deployedZ);
              u.siegeY=0;
              // No fake G5.4 unit identities, deaths, health or weapon balance.
            }
            squad.x=tx;squad.z=tz;squad.homeX=tx;squad.homeZ=tz;
            squad.rallyX=tx;squad.rallyZ=tz;
            squad.targetX=tx;squad.targetZ=tz;
            squad.lastMoveX=tx;squad.lastMoveZ=tz;
            squad.facing=squad.team==='blue'?Math.PI:0;
            squad.order=squad.team==='blue'?'advance':'hold';
          }
        }
        let nativeSiegeEquipment=null;
        function nativeSiegeResetEquipment(){
          nativeSiegeGateOpen=false;
          nativeSiegeGateMesh.visible=true;
          if(!castleMapData.worldMeshes.includes(nativeSiegeGateMesh))castleMapData.worldMeshes.push(nativeSiegeGateMesh);
          if(!worldMeshes.includes(nativeSiegeGateMesh))worldMeshes.push(nativeSiegeGateMesh);
          if(!castleMapData.colliders.includes(nativeSiegeGateBox))
            castleMapData.colliders.push(nativeSiegeGateBox);
          colliders.length=0;colliders.push(...castleMapData.colliders);
          nativeSiegeRam.position.set(0,0,-63);
          nativeSiegeRam.rotation.z=0;nativeSiegeRam.scale.y=1;
          nativeSiegeCatapult.rotation.z=0;nativeSiegeCatapult.scale.y=1;
          nativeSiegeTower.position.set(28,0,-62);
          nativeSiegeTower.rotation.z=0;
          nativeSiegeTower.scale.set(1,1,1);
          nativeSiegeTowerWood.color.setHex(0x785438);
          nativeSiegeTowerWood.emissive.setHex(0);
          nativeSiegeTowerWood.emissiveIntensity=0;
          nativeSiegeTowerBridge.visible=false;
          // A prior destroyed tower leaves low wreckage, but a new battle
          // starts with the same original side-beam collision height.
          for(const b of nativeSiegeTowerCollisions){b.minY=0;b.maxY=7.6;}

          nativeSiegeTowerUpdateCollision();
          for(const r of nativeSiegeTowerRamps){
            const i=castleMapData.ramps.indexOf(r);
            if(i>=0)castleMapData.ramps.splice(i,1);
            const j=ramps.indexOf(r);if(j>=0)ramps.splice(j,1);
          }
          nativeSiegeRamCollision.minZ=-66;nativeSiegeRamCollision.maxZ=-60;
          nativeSiegeRamCollision.minY=0;nativeSiegeRamCollision.maxY=3.1;
          nativeSiegeCatapultCollision.minY=0;nativeSiegeCatapultCollision.maxY=3.3;
          nativeSiegeArm.rotation.x=0;
          nativeSiegeMetal.emissive.setHex(0);
          nativeSiegeStoneMesh.visible=false;
          nativeSiegeEquipment={gateHp:600,ramHp:340,catHp:280,
            ramCrewAssigned:false,catCrewAssigned:false,
            ramCrew:0,catCrew:0,ramHits:0,catHits:0,
            ramTime:0,catTime:0,catProjectile:null,
            catPhysicsWorldReady:false,catMatrixSyncs:0,
            catLaunches:0,catBlocked:0,catMisses:0,
            catLastImpactKind:null,
            towerAssigned:false,towerCrew:0,towerHp:400,
            towerDeployed:false,towerBoarded:0,towerCrossed:0,
            towerClimbers:new Map(),towerFallers:new Map(),
            towerLastCollisionZ:-62,towerDestroyed:false,
            towerCollapseAge:0,towerLastImpactAt:-Infinity,
            towerDefenderShots:0,towerDefenderHits:0,
            towerDefenderDamage:0,towerFallsStarted:0,
            towerFallsLanded:0,towerSafetyLandingStaggers:0,
            towerReturnOrder:false,towerManualOverride:false,
            towerReplanSeconds:0,towerGoal:null,
            defenderShots:0,defenderHits:0,defenderBlocked:0,
            defenderMisses:0,defenderDamage:0,defenderShotEvents:[],
            ramDestroyed:false,catDestroyed:false,ramStrikeVerified:0,
            lastCollisionSyncZ:-63,
            initialRealDefenders:10,defenderRearGuardReplans:0,
            crewRetargetTime:0,captureTime:0,win:false,
            lastRamCommand:null,lastCatCommand:null,
            actualCrewOrders:0,failedCrewOrders:0,
            assaultPlans:{},assaultPhase:'gate-closed',
            assaultOrders:0,assaultFailed:0,assaultCheckTime:0,
            assaultWatchdogReplans:0,
            captureHeld:0,captureResets:0};
          nativeSiegeWallBlocks=0;
          syncKissSiegeAssault(nativeSiegeEquipment);
           document.getElementById('native-siege-notice').textContent='Kuşatma emrini seç.';
          navigator=ArenaNavigation.createNavigator(colliders,ramps,nativeSiegeNavigation);
        }
        // Native G5.4 POSITION orders, not a fake "move to equipment" button.
        // Only the command authority on an existing blue squad is leased;
        // no soldier is created, respawned, moved instantaneously or healed.
        function nativeSiegeOrderCrew(type,targetX,targetZ,purpose=null){
          if(!nativeSiegeMode||!meadowBattleState||!nativeSiegeEquipment||
             !Number.isFinite(targetX)||!Number.isFinite(targetZ))return false;
          const squad=meadowBattleState.squads.find(s=>
            s.team==='blue'&&s.type===type&&s.alive>0);
          if(!squad)return false;
          const wasControlled=squad.playerControlled;
          if(!wasControlled)squad.playerControlled=true;
          // G5.4 makes an authentic 3D-world-obstacle-aware position route
          // exactly ONCE on each actual order, never on every animation frame.
          const ok=ArenaArmyBattle.setDestination(meadowBattleState,
            squad.id,targetX,targetZ,true);
          if(!ok&&!wasControlled)squad.playerControlled=false;
          if(ok){
            squad.siegeEquipmentRole=purpose||
              (type==='pike'?'ram':type==='bow'?'catapult':'assault');
            squad.siegeEquipmentDestination={x:targetX,z:targetZ};
          }
          return ok;
        }
        // Real original soldiers must not move through the new physical
        // south wall or a still-closed gate. An AI step's short movement is
        // rolled back *only* on actual wall crossing; health/AI IDs unchanged.
        let nativeSiegeWallBlocks=0;
        function nativeSiegeSegmentHitsBox(from,to,box,pad=.65){
          let lo=0,hi=1;
          for(let axis=0;axis<2;axis++){
            const minimum=(axis===0?box.minX:box.minZ)-pad;
            const maximum=(axis===0?box.maxX:box.maxZ)+pad;
            const value=axis===0?from.x:from.z;
            const delta=(axis===0?to.x:to.z)-value;
            if(Math.abs(delta)<1e-10){
              if(value<minimum||value>maximum)return false;
              continue;
            }
            const a=(minimum-value)/delta,b=(maximum-value)/delta;
            lo=Math.max(lo,Math.min(a,b));
            hi=Math.min(hi,Math.max(a,b));
            if(lo>hi)return false;
          }
          return lo<=hi;
        }
        // Reuse the previous-pose records; the battle step cannot retain them.
        const siegePoseBuffer=[];
        function captureSiegePoses(soldiers){
          siegePoseBuffer.length=soldiers.length;
          for(let i=0;i<soldiers.length;i++){
            const u=soldiers[i],p=siegePoseBuffer[i]||(siegePoseBuffer[i]={x:0,z:0});
            p.x=u.x;p.z=u.z;
          }
          return siegePoseBuffer;
        }
        const siegeConstraintTo={x:0,z:0};
        function nativeSiegeConstrainOriginalG54(before){
          if(!nativeSiegeMode||!meadowBattleState)return;
          const walls=nativeSiegeGateOpen?
            [...nativeSiegeWallBoxes,nativeSiegeRamCollision,nativeSiegeCatapultCollision,
              ...nativeSiegeTowerCollisions]:
            [...nativeSiegeWallBoxes,nativeSiegeGateBox,
              nativeSiegeRamCollision,nativeSiegeCatapultCollision,
              ...nativeSiegeTowerCollisions];
          for(let i=0;i<meadowBattleState.soldiers.length;i++){
            const u=meadowBattleState.soldiers[i],old=before[i];
            if(!u.alive||!old||!Number.isFinite(u.x)||!Number.isFinite(u.z))continue;
            const from=old,to=siegeConstraintTo;
            to.x=u.x;to.z=u.z;
            if(Math.hypot(to.x-from.x,to.z-from.z)<1e-8)continue;
            // Preserve a verified prior physical pose, never teleport a body.
            if(walls.some(box=>
              !nativeSiegeSegmentHitsBox(from,from,box)&&
              nativeSiegeSegmentHitsBox(from,to,box))){
              u.x=old.x;u.z=old.z;nativeSiegeWallBlocks++;
            }
          }
        }
        // AK-NATIVE-02: Move only existing, living G5.4 squads; NO standalone
        // siege runtime. Real soldier positions and native G5.4 path checks
        // determine whether an assault phase has advanced.
        const nativeSiegeBreachGoals=Object.freeze({
          pike:Object.freeze({x:-19,z:-16}),
          sword:Object.freeze({x:19,z:-16})
        });
        const nativeSiegeCourtyardGoals=Object.freeze({
          pike:Object.freeze({x:-23,z:12}),
          sword:Object.freeze({x:23,z:12})
        });
        function nativeSiegeGoalSame(a,b){
          return !!a&&!!b&&Math.hypot(a.x-b.x,a.z-b.z)<1.2;
        }
        function nativeSiegeLaunchAssault(reissue=false){
          const st=nativeSiegeEquipment;
          if(!nativeSiegeMode||!st||!meadowBattleState||
             !nativeSiegeGateOpen||st.win)return false;
          let accepted=0;
          for(const type of ['pike','sword']){
            const squad=meadowBattleState.squads.find(u=>
              u.team==='blue'&&u.type===type&&u.alive>0);
            if(!squad)continue;
            const existing=st.assaultPlans[type];
            if(!reissue&&existing)continue;
            const goal=nativeSiegeBreachGoals[type];
            const ok=nativeSiegeOrderCrew(type,goal.x,goal.z,'breach');
            if(ok){
              st.assaultPlans[type]={phase:'breach',goal:{...goal},
                replans:0,closest:Infinity,lastProgressAt:meadowBattleState.elapsed};
              st.assaultOrders++;accepted++;
            }else st.assaultFailed++;
          }
          if(accepted){st.assaultPhase='breaching';}
          return accepted>0;
        }
        function nativeSiegeAdvanceAssault(dt){
          const st=nativeSiegeEquipment;
          if(!nativeSiegeMode||!st||!nativeSiegeGateOpen||st.win)return;
          st.assaultCheckTime-=dt;
          if(st.assaultCheckTime>0)return;
          st.assaultCheckTime=1.25; // original native G5.4 planning clock
          for(const type of ['pike','sword']){
            const plan=st.assaultPlans[type];
            if(!plan||(plan.phase!=='breach'&&plan.phase!=='courtyard'))continue;
            const squad=meadowBattleState.squads.find(u=>
              u.team==='blue'&&u.type===type&&u.alive>0);
            if(!squad){plan.phase='eliminated';continue;}
            if(!nativeSiegeGoalSame(squad.routeGoal,plan.goal)){
              // A later human order is ALWAYS authoritative, including F6/F9.
              plan.phase='manual';continue;
            }
            const survivors=meadowBattleState.soldiers.filter(u=>
              u.alive&&u.hp>0&&u.team==='blue'&&u.squadId===squad.id);
            if(!survivors.length){plan.phase='eliminated';continue;}
            if(plan.phase==='breach'){
              // Gate passage must be made by living, physical G5.4 actors.
              const crossed=survivors.filter(u=>
                u.z>-27&&Math.abs(u.x)>12&&Math.abs(u.x)<37).length;
              if(crossed>=2){
                const goal=nativeSiegeCourtyardGoals[type];
                const ok=nativeSiegeOrderCrew(type,goal.x,goal.z,'courtyard');
                if(ok){
                  plan.phase='courtyard';plan.goal={...goal};
                  plan.closest=Infinity;plan.lastProgressAt=meadowBattleState.elapsed;
                  st.assaultOrders++;st.assaultPhase='courtyard';
                }else st.assaultFailed++;
                continue;
              }
            }
            // AK-NATIVE-07: native route replanning only when living units have
            // made NO physical progress for 15 seconds. Never teleport or
            // overwrite a manual waypoint. Two retries max per original order.
            const closest=Math.min(...survivors.map(u=>
              Math.hypot(u.x-plan.goal.x,u.z-plan.goal.z)));
            if(closest+0.75<(plan.closest??Infinity)){
              plan.closest=closest;plan.lastProgressAt=meadowBattleState.elapsed;
            }
            if(closest<5||(plan.replans||0)>=2||
               meadowBattleState.elapsed-(plan.lastProgressAt??0)<15)continue;
            const ok=nativeSiegeOrderCrew(type,plan.goal.x,plan.goal.z,
              plan.phase==='breach'?'breach':'courtyard');
            plan.lastProgressAt=meadowBattleState.elapsed;
            if(ok){plan.replans++;st.assaultWatchdogReplans++;
              plan.closest=closest;st.assaultOrders++;
            }else st.assaultFailed++;
          }
        }
        // AK-NATIVE-04: original G5.4 sword soldier's real physical tower path.
        function nativeSiegeTowerUpdateCollision(){
          for(let i=0;i<nativeSiegeTowerCollisions.length;i++){
            const b=nativeSiegeTowerCollisions[i];
            b.minZ=nativeSiegeTower.position.z-4;
            b.maxZ=nativeSiegeTower.position.z+4;
          }
        }
        function nativeSiegeTowerActualWallContact(){
          // The tower's drawbridge root must touch the SOUTH wall plane.
          // No deployment while parked farther than the actual stone wall.
          return nativeSiegeTower.position.z+4.25>=-44.5-.1&&
            nativeSiegeTower.position.z+4.25<=-44.5+.55&&
            nativeSiegeTower.position.x>8&&nativeSiegeTower.position.x<44;
        }
        function nativeSiegeTowerDeploy(){
          const st=nativeSiegeEquipment;
          if(!st||st.towerDestroyed||st.towerHp<=0||
             st.towerDeployed||!nativeSiegeTowerActualWallContact())return false;
          st.towerDeployed=true;
          nativeSiegeTowerBridge.visible=true;
          for(const r of nativeSiegeTowerRamps){
            if(!castleMapData.ramps.includes(r))castleMapData.ramps.push(r);
            if(!ramps.includes(r))ramps.push(r);
          }
          // Existing player FPS ramp solver and original arena navigation both
          // now use exactly these same physical slope/bridge heights.
          navigator=ArenaNavigation.createNavigator(colliders,ramps,nativeSiegeNavigation);
          document.getElementById('native-siege-notice').textContent=
            '🏰 KUŞATMA KULESİ SURA DAYANDI! F6 ile emirli gerçek kılıçlılar rampadan çıkıyor.';
          return true;
        }
        const nativeSiegeTowerRoute=[
          {x:28,z:-54.2,y:0},
          {x:28,z:-46.4,y:8.05},
          {x:28,z:-37.6,y:8.05},
          {x:28,z:-28.5,y:0},
          {x:28,z:-24.5,y:0}
        ];
        function nativeSiegeTowerPathStep(dt){
          const st=nativeSiegeEquipment;
          if(!st||st.towerDestroyed||st.towerHp<=0||
             !st.towerDeployed||!meadowBattleState||st.win)return;
          const sword=meadowBattleState.squads.find(u=>u.team==='blue'&&
            u.type==='sword'&&u.alive>0);
          if(!sword)return;
          // Never override a new manually issued order: F6 was the player's
          // explicit original G5.4 authorization for tower passage.
          if(!st.towerReturnOrder&&
              !nativeSiegeGoalSame(sword.routeGoal,st.towerGoal)){
            st.towerManualOverride=true;
          }
          // A command change must not strand people in midair: climbers
          // already on the bridge finish their continuous safe descent.
          if(st.towerManualOverride&&st.towerClimbers.size===0)return;
          const living=meadowBattleState.soldiers.filter(u=>
            u.alive&&u.hp>0&&u.team==='blue'&&u.squadId===sword.id);
          // Board ONLY genuinely present nearby native G5.4 soldiers. Each
          // retains original ID, HP, weapon, squad and combat engine authority.
          for(const u of living){
            if(st.towerManualOverride||st.towerReturnOrder||st.towerClimbers.size>=8)break;
            if(st.towerClimbers.has(u.id)||u.siegeTowerDone)continue;
            if(Math.hypot(u.x-28,u.z-(-54.2))>12)continue;
            st.towerClimbers.set(u.id,{id:u.id,x:u.x,y:0,z:u.z,
              stage:0,completed:false});
            st.towerBoarded++;
          }
          for(const [id,walk] of st.towerClimbers){
            const u=meadowBattleState.soldiers[id];
            if(!u||!u.alive||u.hp<=0){st.towerClimbers.delete(id);continue;}
            const point=nativeSiegeTowerRoute[walk.stage];
            if(!point){
              u.siegeY=0;u.siegeTowerDone=true;
              st.towerClimbers.delete(id);st.towerCrossed++;
              continue;
            }
            const dx=point.x-walk.x,dz=point.z-walk.z,dy=point.y-walk.y;
            const length=Math.hypot(dx,dz,dy);
            const step=Math.min(length,dt*3.3);
            if(length>.00001){
              walk.x+=dx/length*step;walk.z+=dz/length*step;
              walk.y+=dy/length*step;
            }
            u.x=walk.x;u.z=walk.z;u.siegeY=walk.y;
            u.facing=0;
            // A short native combat hold prevents phantom ground-plane shots
            // from the high ramp while real soldier climbs.
            u.reload=Math.max(u.reload,.18);
            if(length<=step+.0001)walk.stage++;
          }
          // Resume the SAME squad's original combat/pathfinding after genuine
          // walkers have physically entered the castle; no victory shortcut.
          if(st.towerCrossed>=2&&!st.towerReturnOrder&&!st.towerManualOverride){
            st.towerReturnOrder=true;
            const ok=nativeSiegeOrderCrew('sword',23,12,'tower-courtyard');
            if(!ok)st.towerReturnOrder=false;
          }
        }
        // Original shared instanced G5.4 bot art remains unchanged. Only the
        // matrix height of the 0..8 real soldiers on the tower is offset so
        // their original helmets/arms/legs actually render ON the walkway.
        const nativeSiegeTowerMatrix=new THREE.Matrix4();
        // OPT-ME3/KU3: the existing arrow renderer updates every fixed slot,
        // but only live prefix slots need a draw. No projectile physics change.
        function syncArmyArrowDrawCount(){
            if(!meadowBattleVisual||!meadowBattleState)return;
            const arrows=meadowBattleVisual.flightArrows;
            arrows.count=Math.min(arrows.instanceMatrix.count,meadowBattleState.projectiles.length);
        }
        function nativeSiegeTowerRenderSoldiers(){
          const st=nativeSiegeEquipment;
          if(!nativeSiegeMode||!st||!meadowBattleVisual)return;
          for(const walk of [...st.towerClimbers.values(),
                               ...st.towerFallers.values()]){
            if(walk.y<=.001)continue;
            const u=meadowBattleState.soldiers[walk.id];
            if(!u?.alive)continue;
            const group=meadowBattleVisual.roles[u.type];
            if(!group)continue;
            const slot=group.slots.get(u.id);
            if(slot===undefined)continue;
            if(meadowBattleVisual.teamBands){
              const bands=meadowBattleVisual.teamBands;bands.getMatrixAt(u.id,nativeSiegeTowerMatrix);
              nativeSiegeTowerMatrix.elements[13]+=walk.y;bands.setMatrixAt(u.id,nativeSiegeTowerMatrix);bands.instanceMatrix.needsUpdate=true;
            }
            for(const part of Object.values(group.parts)){
              for(const inst of part.meshes){
                inst.getMatrixAt(slot,nativeSiegeTowerMatrix);
                nativeSiegeTowerMatrix.elements[13]+=walk.y;
                inst.setMatrixAt(slot,nativeSiegeTowerMatrix);
                inst.instanceMatrix.needsUpdate=true;
              }
            }
          }
        }
        function nativeSiegeTowerUpdate(dt){
          const st=nativeSiegeEquipment;
          if(!st||st.towerDestroyed||st.towerHp<=0||
             !meadowBattleState||!st.towerAssigned||st.win)return;
          const sword=meadowBattleState.squads.find(q=>q.team==='blue'&&q.type==='sword');
          if(!st.towerDeployed&&sword&&st.towerGoal&&
             !nativeSiegeGoalSame(sword.routeGoal,st.towerGoal)){
             st.towerManualOverride=true;st.towerAssigned=false;return;
          }
          st.towerCrew=meadowBattleState.soldiers.filter(u=>u.alive&&u.hp>0&&
            u.team==='blue'&&u.type==='sword'&&
            Math.hypot(u.x-nativeSiegeTower.position.x,
              u.z-nativeSiegeTower.position.z)<13).length;
          if(!st.towerDeployed&&st.towerCrew>=3&&st.towerHp>0){
            nativeSiegeTower.position.z=Math.min(-48.75,
              nativeSiegeTower.position.z+dt*.95);
            nativeSiegeTowerUpdateCollision();
            st.towerReplanSeconds-=dt;
            if(st.towerReplanSeconds<=0&&
               Math.abs(st.towerGoal.z-(nativeSiegeTower.position.z-2.5))>2.5){
              const z=nativeSiegeTower.position.z-2.5;
              if(nativeSiegeOrderCrew('sword',20,z,'tower')){
                st.towerGoal={x:20,z};st.actualCrewOrders++;
              }else st.failedCrewOrders++;
              st.towerReplanSeconds=2.3;
            }
            if(Math.abs(nativeSiegeTower.position.z-st.towerLastCollisionZ)>1.4){
              st.towerLastCollisionZ=nativeSiegeTower.position.z;
              ArenaArmyBattle.setWorldObstacles(meadowBattleState,nativeSiegeNativeBoxes());
            }
            if(nativeSiegeTowerActualWallContact())nativeSiegeTowerDeploy();
          }
          if(st.towerDeployed)nativeSiegeTowerPathStep(dt);
        }
        // AK-NATIVE-05: destroyed tower is real original-world wreckage.
        // Only existing live G5.4 climbers fall from their ACTUAL height;
        // they are never teleported, cloned, healed or automatically killed.
        function nativeSiegeDestroyTower(shooterId){
          const st=nativeSiegeEquipment;
          if(!st||st.towerDestroyed||st.towerHp>0)return false;
          st.towerHp=0;st.towerDestroyed=true;st.towerAssigned=false;
          st.towerDeployed=false;st.towerCrew=0;
          st.towerCollapseAge=0;
          nativeSiegeTowerBridge.visible=false;
          for(const r of nativeSiegeTowerRamps){
            const i=castleMapData.ramps.indexOf(r);
            if(i>=0)castleMapData.ramps.splice(i,1);
            const j=ramps.indexOf(r);
            if(j>=0)ramps.splice(j,1);
          }
          // Keep only low physical rubble; the elevated walkway disappears
          // from both original player and G5.4 navigation world.
          for(const b of nativeSiegeTowerCollisions){
            b.minY=0;b.maxY=1.25;
          }
          for(const [id,walk] of st.towerClimbers){
            const u=meadowBattleState?.soldiers[id];
            if(!u?.alive||u.hp<=0)continue;
            st.towerFallers.set(id,{id,x:walk.x,z:walk.z,y:walk.y,
              vy:0,dropHeight:walk.y,stage:'falling'});
            st.towerFallsStarted++;
          }
          st.towerClimbers.clear();
          if(meadowBattleState)
            ArenaArmyBattle.setWorldObstacles(meadowBattleState,
              nativeSiegeNativeBoxes());
          navigator=ArenaNavigation.createNavigator(colliders,ramps,
            nativeSiegeNavigation);
          document.getElementById('native-siege-notice').textContent=
            '⚔️ Kırmızı G5.4 tüfekçi #'+shooterId+
            ' kuşatma kulesini yıktı! Üst köprü kapandı; gerçek askerler yere iniyor.';
          return true;
        }
        function nativeSiegeTowerCollapseStep(dt){
          const st=nativeSiegeEquipment;
          if(!st)return;
          if(st.towerDestroyed){
            st.towerCollapseAge=Math.min(2,st.towerCollapseAge+dt);
            const f=Math.min(1,st.towerCollapseAge/1.4);
            nativeSiegeTower.rotation.z=-.25*f;
            nativeSiegeTower.scale.y=1-.52*f;
            nativeSiegeTowerWood.color.setHex(f>=1?0x49372c:0x785438);
            for(const [id,fall] of st.towerFallers){
              const u=meadowBattleState?.soldiers[id];
              if(!u?.alive||u.hp<=0){st.towerFallers.delete(id);continue;}
              // Gravity is integrated continuously; never set y=0 while
              // above ground. Original native combat is held while falling.
              // The south wall itself remains solid even after tower loss.
              // A soldier dropping onto its 7m battlement cannot fall
              // THROUGH the stone: balance on top, step off the INNER edge,
              // then resume gravity. Real X/Z/Y change continuously.
              const onStone=fall.x>8&&fall.x<44&&
                fall.z>=-44.52&&fall.z<=-39.35&&fall.y>=6.97;
              if(onStone){
                fall.y=Math.max(7.08,
                  fall.y+fall.vy*dt-.5*19.6*dt*dt);
                fall.vy=0;
                fall.z=Math.min(-39.30,fall.z+3.35*dt);
                fall.stage='crossing-surviving-stone';
              }else{
                const nextY=fall.y+fall.vy*dt-.5*19.6*dt*dt;
                fall.vy-=19.6*dt;
                fall.y=Math.max(0,nextY);
                fall.stage='falling';
              }
              u.x=fall.x;u.z=fall.z;u.siegeY=fall.y;
              u.reload=Math.max(u.reload,.30);
              if(fall.y<=0){
                st.towerFallers.delete(id);
                st.towerFallsLanded++;
                // Ground stabilization uses native stamina and reload only;
                // there is no fabricated injury/damage event or new actor.
                if(fall.dropHeight>2.8){
                  u.stamina=Math.max(.2,u.stamina-.16);
                  u.reload=Math.max(u.reload,.65);
                  st.towerSafetyLandingStaggers++;
                }
              }
            }
          }
          // Localized authentic 3D equipment impact flash, not global wood.
          const flash=Math.max(0,1-
            (meadowBattleState.elapsed-st.towerLastImpactAt)/.33);
          nativeSiegeTowerWood.emissive.setHex(flash>0?0xab401c:0);
          nativeSiegeTowerWood.emissiveIntensity=flash*.8;
        }
        function nativeSiegeTowerProtectNativeActors(){
          const st=nativeSiegeEquipment;
          if(!st||!meadowBattleState)return;
          // Prevent original ground-plane AI fire from soldiers that are
          // physically above the original soldier's Y=0 assumption.
          for(const walk of [...st.towerClimbers.values(),
                             ...st.towerFallers.values()]){
            const u=meadowBattleState.soldiers[walk.id];
            if(u?.alive&&walk.y>.5)u.reload=Math.max(u.reload,.5);
          }
        }
        // AK-NATIVE-05: choose the frontmost actual tower frame, rather than
        // hitting its empty interior (an AABB around the whole tower would
        // generate artificial hits on open space and open climbing lanes).
        function nativeSiegeTargetEquipmentEntry(from,ray,range,target){
          const boxes=target.kind==='tower'?
            nativeSiegeTowerCollisions:[target.box];
          let nearest=null;
          for(const box of boxes){
            const hit=nativeSiegeEquipmentRayEntry(from,ray,range,box);
            if(hit!==null&&(nearest===null||hit<nearest))nearest=hit;
          }
          return nearest;
        }
        // AK-NATIVE-03: physical 3D first-contact fire against siege equipment.
        // Only existing red G5.4 musketeers consume their OWN native reload.
        // Never copy a soldier or create a second parallel firing clock.
        function nativeSiegeEquipmentRayEntry(from,vector,range,box){
          if(!box||range<=0)return null;
          let entry=0,exit=range;
          for(const a of ['x','y','z']){
            const low=box['min'+a.toUpperCase()];
            const high=box['max'+a.toUpperCase()];
            if(Math.abs(vector[a])<1e-10){
              if(from[a]<low||from[a]>high)return null;
              continue;
            }
            const t1=(low-from[a])/vector[a],t2=(high-from[a])/vector[a];
            entry=Math.max(entry,Math.min(t1,t2));
            exit=Math.min(exit,Math.max(t1,t2));
            if(entry>exit)return null;
          }
          return entry>=0&&entry<=range?entry:null;
        }
        function nativeSiegeUpdateEquipmentCollision(){
          const z=nativeSiegeRam.position.z;
          nativeSiegeRamCollision.minZ=z-3;
          nativeSiegeRamCollision.maxZ=z+3;
        }
        function nativeSiegeRamActualHeadContact(){
          const gate=nativeSiegeGateBox;
          // The rendered iron ram nose projects 3.4m forward from the
          // moving real Three.js group; contact is NOT a distance timer.
          const nose=nativeSiegeRam.position.z+3.4;
          return !nativeSiegeGateOpen&&nativeSiegeRam.position.x+0.425>=gate.minX&&
            nativeSiegeRam.position.x-0.425<=gate.maxX&&
            nose>=gate.minZ-.04&&nose<=gate.maxZ+.4;
        }
        function nativeSiegeDestroyEquipment(kind,shooterId){
          const st=nativeSiegeEquipment;
          if(!st||!['ram','cat'].includes(kind))return false;
          const field=kind==='ram'?'ramHp':'catHp';
          if(st[field]>0)return false;
          st[field]=0;
          if(kind==='ram'){
            st.ramDestroyed=true;st.ramCrewAssigned=false;
            // The visual frame collapses, so its live original-world
            // collision must collapse too. Never leave a ghost 3m wall.
            nativeSiegeRamCollision.minY=0;nativeSiegeRamCollision.maxY=1.05;
            nativeSiegeRam.rotation.z=-.14;nativeSiegeRam.scale.y=.68;
          }else{
            st.catDestroyed=true;st.catCrewAssigned=false;
            nativeSiegeCatapultCollision.minY=0;nativeSiegeCatapultCollision.maxY=1.05;
            st.catProjectile=null;nativeSiegeStoneMesh.visible=false;
            nativeSiegeCatapult.rotation.z=.12;
            nativeSiegeCatapult.scale.y=.7;
            nativeSiegeArm.rotation.x=-.5;
          }
          // Invalidate stale native bot and player routes against collapsed
          // debris on this exact castle map; Arena/Meydan are untouched.
          if(meadowBattleState)ArenaArmyBattle.setWorldObstacles(
            meadowBattleState,nativeSiegeNativeBoxes());
          navigator=ArenaNavigation.createNavigator(colliders,ramps,
            nativeSiegeNavigation);
          document.getElementById('native-siege-notice').textContent=
            '⚔️ Kırmızı G5.4 tüfekçi #'+shooterId+' gerçek '+
            (kind==='ram'?'koçbaşını':'mancınığı')+' etkisiz bıraktı.';
          return true;
        }
        function nativeSiegeDefenderCounterfire(){
          const st=nativeSiegeEquipment;
          if(!nativeSiegeMode||!st||st.win||
            !meadowBattleState||meadowBattleState.winner)return;
          const a=meadowBattleState;
          const maxRange=ArenaArmyBattle.TYPES.musket.range;
          const reload=ArenaArmyBattle.TYPES.musket.cooldown;
          for(const u of a.soldiers){
            if(!u.alive||u.hp<=0||u.team!=='red'||u.type!=='musket'||
               // Every third existing native musket may CHOOSE equipment.
               // It spends its ORIGINAL 15s reload, never an extra shot.
               u.id%3!==0||u.reload>.000001||a.squads[u.squadId]?.fireMode==='hold')continue;
            const targets=[
              {kind:'ram',box:nativeSiegeRamCollision,world:nativeSiegeRam,
                hp:nativeSiegeGateOpen?0:st.ramHp,amount:32},
              {kind:'cat',box:nativeSiegeCatapultCollision,world:nativeSiegeCatapult,
                hp:nativeSiegeGateOpen?0:st.catHp,amount:28},
              {kind:'tower',world:nativeSiegeTower,
                hp:st.towerHp,amount:32}
            ].filter(t=>t.hp>0&&Math.hypot(u.x-t.world.position.x,
              u.z-t.world.position.z)<=maxRange);
            // Prioritize a deployed wall-bridge that can bypass the gate, but
            // ALWAYS verify physical first-contact before consuming ammo.
            // Other siege machines remain valid when the gate is intact.
            const danger=t=>t.kind==='tower'&&
              (st.towerDeployed||st.towerAssigned)?17:0;
            targets.sort((x,y)=>
              Math.hypot(u.x-x.world.position.x,u.z-x.world.position.z)-danger(x)-
              (Math.hypot(u.x-y.world.position.x,u.z-y.world.position.z)-danger(y)));
            for(const t of targets){
              const from={x:u.x,y:1.85,z:u.z};
              const goal={x:t.world.position.x,y:1.75,z:t.world.position.z};
              const dx=goal.x-from.x,dz=goal.z-from.z;
              const length=Math.hypot(dx,dz);
              if(length<3||length>maxRange)continue;
              // G5.4's original lane/obstacle helpers have first authority.
              const direction={x:dx/length,y:(goal.y-from.y)/length,z:dz/length};
              const solid=ArenaArmyBattle.firstWorldObstacle(a,from,direction,length);
              const near=nativeSiegeTargetEquipmentEntry(from,direction,length,t);
              if(near===null||solid!==null&&solid<near-.035)continue;
              const before=ArenaArmyBattle.raycastSoldier(a,from,direction,near,
                'red',{firstBody:true,returnFriendly:true,ignoreSoldierId:u.id});
              if(before&&before.distance<near-.025)continue;
              // This actual existing soldier's weapon is now spent, whether
              // aim disperses to a miss or physically strikes equipment.
              u.reload=reload;
              u.attackPose=.30;
              u.stamina=Math.max(.45,u.stamina-.018);
              st.defenderShots++;
              if(t.kind==='tower')st.towerDefenderShots++;
              const seed=Math.imul((a.tick+7)^u.id,1664525)>>>0;
              const roll=seed/4294967296-.5;
              const yaw=Math.atan2(dx,dz)+roll*.20;
              const ray={x:Math.sin(yaw),y:direction.y,z:Math.cos(yaw)};
              const hit=nativeSiegeTargetEquipmentEntry(from,ray,maxRange,t);
              const obstacle=hit===null?null:ArenaArmyBattle.firstWorldObstacle(a,from,ray,hit);
              const body=hit===null?null:ArenaArmyBattle.raycastSoldier(a,from,ray,hit,
                'red',{firstBody:true,returnFriendly:true,ignoreSoldierId:u.id});
              const other=targets.find(q=>q.kind!==t.kind&&q.hp>0&&
                nativeSiegeTargetEquipmentEntry(from,ray,hit??maxRange,q)!==null);
              let outcome='miss',dealt=0;
              if(hit===null){st.defenderMisses++;}
              else if(obstacle!==null&&obstacle<hit-.035||
                  body&&body.distance<hit-.025||other&&
                  nativeSiegeTargetEquipmentEntry(from,ray,maxRange,other)<hit-.025){
                st.defenderBlocked++;outcome='blocked';
              }else{
                const field=t.kind==='ram'?'ramHp':
                  t.kind==='cat'?'catHp':'towerHp';
                dealt=Math.min(st[field],t.amount);
                st[field]-=dealt;
                outcome='hit';st.defenderHits++;st.defenderDamage+=dealt;
                if(t.kind==='tower'){
                  st.towerDefenderHits++;st.towerDefenderDamage+=dealt;
                  st.towerLastImpactAt=a.elapsed;
                  if(st.towerHp===0)nativeSiegeDestroyTower(u.id);
                }else if(st[field]===0)
                  nativeSiegeDestroyEquipment(t.kind,u.id);
              }
              st.defenderShotEvents.push({tick:a.tick,shooterId:u.id,
                target:t.kind,outcome,dealt,remaining:st[
                  t.kind==='ram'?'ramHp':t.kind==='cat'?'catHp':'towerHp']});
              if(st.defenderShotEvents.length>16)st.defenderShotEvents.shift();
              break; // One original 15s musket shot; no two equipment hits.
            }
          }
        }
        function nativeSiegeDamageGate(amount,source){
          const st=nativeSiegeEquipment;
          if(!st||nativeSiegeGateOpen||!Number.isFinite(amount)||amount<=0)return;
          st.gateHp=Math.max(0,st.gateHp-amount);
          if(source==='ram')st.ramHits++;else st.catHits++;
          if(st.gateHp===0){
            nativeSiegeGateOpen=true;
            nativeSiegeGateMesh.visible=false;
            for(const list of [castleMapData.worldMeshes,worldMeshes]){
              const i=list.indexOf(nativeSiegeGateMesh);if(i>=0)list.splice(i,1);
            }
            const j=castleMapData.colliders.indexOf(nativeSiegeGateBox);
            if(j>=0)castleMapData.colliders.splice(j,1);
            colliders.length=0;colliders.push(...castleMapData.colliders);
            navigator=ArenaNavigation.createNavigator(colliders,ramps,nativeSiegeNavigation);
            ArenaArmyBattle.setWorldObstacles(meadowBattleState,nativeSiegeNativeBoxes());
            // The central keep is solid! Send two real flanking infantry
            // squads through the gate and AROUND it, never into its wall.
            syncKissSiegeAssault(st);
            const ordered=nativeSiegeLaunchAssault();
            document.getElementById('native-siege-notice').textContent=
              ordered?'🏰 KAPI YIKILDI! Gerçek G5.4 askerleri kanatlardan iç avluya ilerliyor.':
              '🏰 KAPI YIKILDI! İç avluya taarruz emri ver veya taktik haritayı kullan.';
          }
        }
        function syncKissSiegeAssault(st){
           const available=!!nativeSiegeGateOpen;
           const button=document.getElementById('native-siege-assault-order');
           button.disabled=!available;button.hidden=!available;
           document.getElementById('kiss-siege-assault-condition').hidden=available;
         }
         // YT-05: read-only evidence for existing capture rule and physical depth.
         // The capture strip intentionally remains exactly as it was (no upper Z bound).
         function siegeDepthSnapshot(soldiers,st,gateOpen){
           const sectors={approach:{blue:0,red:0},front:{blue:0,red:0},middle:{blue:0,red:0},rear:{blue:0,red:0},outside:{blue:0,red:0}};
           const capture={blue:0,red:0,beyondRear:{blue:0,red:0}};
           for(const u of soldiers){
             if(!u.alive||!(u.hp>0)||!(u.team==='blue'||u.team==='red'))continue;
             const side=u.team;
             if(Math.abs(u.x)<28&&u.z>4){capture[side]++;if(u.z>=184)capture.beyondRear[side]++;}
             const zone=Math.abs(u.x)>=96||u.z>=184?'outside':u.z<=-10?'approach':u.z<45?'front':u.z<95?'middle':'rear';
             sectors[zone][side]++;
           }
           return {sectors,capture,access:!!gateOpen||st.towerCrossed>=2,holdSeconds:st.captureHeld,holdRequired:15,playerCounts:false,gateOpen:!!gateOpen,towerCrossed:st.towerCrossed};
         }
         function kissSiegeMission(st,attackers,defenders,gateOpen){
           if(st.win)return 'Kale ele geçirildi';
           if(st.captureHeld>0)return 'Asker üstünlüğünü koru · '+attackers+' / '+defenders+' · '+st.captureHeld.toFixed(1)+'/15 sn';
           if(gateOpen||st.towerCrossed>=2)return 'Avluda asker üstünlüğü · '+attackers+' mavi / '+defenders+' kırmızı';
           return 'Kaleye giriş aç · Kapı '+st.gateHp+'/600';
         }
         function kissSiegeVehicleStates(st,gateOpen){
           return [
             {key:'tower',hp:st.towerHp,max:400,destroyed:st.towerDestroyed,crew:st.towerCrew,status:st.towerDestroyed?'Yıkıldı':st.towerDeployed?'Sura dayandı':st.towerAssigned?(st.towerCrew>=3?'İlerliyor':'Mürettebat toplanıyor'):'Emir bekliyor'},
             {key:'ram',hp:st.ramHp,max:340,destroyed:st.ramDestroyed,crew:st.ramCrew,status:st.ramDestroyed?'Yıkıldı':gateOpen?'Kapı açıldı':st.ramCrewAssigned?(st.ramCrew>=3?'Kapıya saldırıyor':'Mürettebat toplanıyor'):'Emir bekliyor'},
             {key:'cat',hp:st.catHp,max:280,destroyed:st.catDestroyed,crew:st.catCrew,status:st.catDestroyed?'Yıkıldı':gateOpen?'Kapı açıldı':st.catCrewAssigned?(st.catCrew>=3?'Ateş görevi':'Mürettebat toplanıyor'):'Emir bekliyor'}
           ];
         }
         function syncKissSiegePresentation(st,attackers,defenders,reset=false){
           const hud=KTKNativeSiegeHud;
           setHudText(hud.mission,kissSiegeMission(st,attackers,defenders,nativeSiegeGateOpen));
           hud.progress.hidden=!(nativeSiegeGateOpen||st.towerCrossed>=2);
           hud.progress.value=st.win?15:st.captureHeld;
           const events={gate:nativeSiegeGateOpen,tower:!!st.towerDestroyed,ram:!!st.ramDestroyed,cat:!!st.catDestroyed,entry:st.towerCrossed>=2,capture:st.captureHeld>0,win:!!st.win};
           const prior=st.kissHudEvents;
           if(reset||!prior){st.kissHudEvents=events;st.kissHudEventUntil=0;hud.event.hidden=true;}
           else{
             const messages=[];
             if(events.gate&&!prior.gate)messages.push('Kapı yıkıldı');
             if(events.entry&&!prior.entry)messages.push('Kule geçidi açıldı');
             if(events.tower&&!prior.tower)messages.push('Kuşatma kulesi yıkıldı');
             if(events.ram&&!prior.ram)messages.push('Koçbaşı yıkıldı');
             if(events.cat&&!prior.cat)messages.push('Mancınık yıkıldı');
             if(events.capture&&!prior.capture)messages.push('Hâkimiyet başladı');
             if(!events.capture&&prior.capture&&!events.win)messages.push('Hâkimiyet kesildi');
             if(events.win&&!prior.win){messages.length=0;messages.push('Kale ele geçirildi');}
             if(messages.length){setHudText(hud.event,messages.join(' · '));st.kissHudEventUntil=meadowBattleState.elapsed+4;hud.event.hidden=false;}
             else if(meadowBattleState.elapsed>=st.kissHudEventUntil)hud.event.hidden=true;
             st.kissHudEvents=events;
           }
           if(reset||(armyTacticalOpen&&kissArmyView==='commands')){
             for(const v of kissSiegeVehicleStates(st,nativeSiegeGateOpen)){
               const card=document.querySelector('[data-kiss-vehicle="'+v.key+'"]');
               card.dataset.damaged=String(v.destroyed||v.hp<=v.max*.3);
               const bar=card.querySelector('progress');if(bar.value!==v.hp)bar.value=v.hp;
               setHudText(card.querySelector('[data-kiss-hp]'),Math.round(v.hp)+'/'+v.max);
               setHudText(card.querySelector('[data-kiss-state]'),v.status+' · '+v.crew+' asker');
             }
           }
         }
         function nativeSiegeUpdate(dt){
          const st=nativeSiegeEquipment;if(!st||!meadowBattleState)return;
          const living=(type,x,z,r)=>meadowBattleState.soldiers.filter(u=>
            u.alive&&u.hp>0&&u.team==='blue'&&u.type===type&&
            Math.hypot(u.x-x,u.z-z)<r).length;
          st.ramCrew=living('pike',nativeSiegeRam.position.x,nativeSiegeRam.position.z,13);
          st.catCrew=living('bow',nativeSiegeCatapult.position.x,nativeSiegeCatapult.position.z,13);
          // Follow the moving ram with authentic command destinations.
          // Throttle plans to one per >2.5 sec and only when it actually moved.
          st.crewRetargetTime-=dt;
          if(!nativeSiegeGateOpen&&st.ramCrewAssigned&&
             st.ramHp>0&&st.crewRetargetTime<=0&&
             (!st.lastRamCommand||Math.abs(st.lastRamCommand.z-(nativeSiegeRam.position.z-6.5))>3.5)){
            const z=nativeSiegeRam.position.z-6.5;
            const accepted=nativeSiegeOrderCrew('pike',0,z);
            st.crewRetargetTime=2.8;
            if(accepted){st.lastRamCommand={x:0,z};st.actualCrewOrders++;}
            else st.failedCrewOrders++;
          }
          if(!nativeSiegeGateOpen&&st.ramCrewAssigned&&st.ramCrew>=3&&st.ramHp>0){
            nativeSiegeRam.position.z=Math.min(-47.9,nativeSiegeRam.position.z+dt*1.45);
            nativeSiegeUpdateEquipmentCollision();
            if(nativeSiegeRamActualHeadContact()){
              st.ramTime+=dt;
              if(st.ramTime>=4.1){
                st.ramTime=0;st.ramStrikeVerified++;
                nativeSiegeDamageGate(43,'ram');
                nativeSiegeMetal.emissive.setHex(0xcc550f);
                nativeSiegeMetal.emissiveIntensity=1;
              }
            }
          }
          nativeSiegeMetal.emissiveIntensity*=.9;
          if(st.ramHp>0&&Math.abs(nativeSiegeRam.position.z-st.lastCollisionSyncZ)>=1.5){
            // G5.4 copies obstacle boxes: refresh occasionally so the
            // moving physical ram does not leave behind ghost cover.
            st.lastCollisionSyncZ=nativeSiegeRam.position.z;
            ArenaArmyBattle.setWorldObstacles(meadowBattleState,nativeSiegeNativeBoxes());
          }
          if(!nativeSiegeGateOpen&&st.catCrewAssigned&&st.catCrew>=3&&st.catHp>0){
            st.catTime+=dt;
            if(!st.catProjectile&&st.catTime>=9.5){
              st.catTime=0;
              const p={x:-22,y:5.4,z:-67.6};
              const target={x:0,y:3.9,z:-42.8};
              const horizontal=Math.hypot(target.x-p.x,target.z-p.z);
              const flight=horizontal/24;
              st.catProjectile={...p,vx:(target.x-p.x)/flight,
                vz:(target.z-p.z)/flight,
                vy:(target.y-p.y+9.5*flight*flight)/flight,life:0};
              st.catLaunches++;nativeSiegeStoneMesh.visible=true;
            }
          }
          if(st.catHp===0&&st.catProjectile){
            st.catProjectile=null;nativeSiegeStoneMesh.visible=false;
          }
          if(st.catProjectile){
            // THREE.Raycaster needs current world matrices. Rendering normally
            // refreshes these, but physics MUST also work before a GPU frame,
            // on a paused/hidden frame, and in deterministic headless tests.
            // All scene obstacles here are STATIC: synchronize only once per
            // new castle match, not per substep or for every soldier.
            if(!st.catPhysicsWorldReady){
              nativeSiegeGateMesh.updateWorldMatrix(true,false);
              for(const mesh of worldMeshes)
                if(mesh.visible)mesh.updateWorldMatrix(true,false);
              st.catPhysicsWorldReady=true;st.catMatrixSyncs++;
            }
            const p=st.catProjectile,steps=Math.max(1,Math.ceil(dt/.014)),h=dt/steps;
            for(let i=0;i<steps&&st.catProjectile;i++){
              const a=new THREE.Vector3(p.x,p.y,p.z);
              const n=new THREE.Vector3(p.x+p.vx*h,p.y+p.vy*h-9.5*h*h,p.z+p.vz*h);
              const ray=new THREE.Raycaster(a,n.clone().sub(a).normalize(),0,a.distanceTo(n));
              const impact=ray.intersectObjects(worldMeshes
                .filter(m=>m.visible&&m!==nativeSiegeOriginalSouthVisual),false)[0];
              const delta=n.clone().sub(a),len=delta.length();
              const body=ArenaArmyBattle.raycastSoldier(meadowBattleState,
                {x:a.x,y:a.y,z:a.z},
                {x:delta.x,y:delta.y,z:delta.z},len,'blue',
                {firstBody:true,returnFriendly:true});
              // A REAL original G5.4 soldier body may physically absorb the
              // stone; no new non-approved soldier splash damage is invented.
              if(body&&(!impact||body.distance<impact.distance-.02)){
                st.catBlocked++;st.catLastImpactKind='native-soldier';
                st.catProjectile=null;nativeSiegeStoneMesh.visible=false;break;
              }
              if(impact){
                if(impact.object===nativeSiegeGateMesh){
                  st.catLastImpactKind='gate';
                  nativeSiegeDamageGate(87,'catapult');
                }else{st.catBlocked++;st.catLastImpactKind='castle-cover';}
                st.catProjectile=null;nativeSiegeStoneMesh.visible=false;break;
              }
              p.x=n.x;p.y=n.y;p.z=n.z;p.vy-=19*h;p.life+=h;
              if(p.y<0||p.life>5.5){
                st.catMisses++;st.catLastImpactKind='miss';
                st.catProjectile=null;nativeSiegeStoneMesh.visible=false;break;
              }
            }
            if(st.catProjectile)nativeSiegeStoneMesh.position.set(p.x,p.y,p.z);
          }
          nativeSiegeArm.rotation.x=st.catDestroyed?-.5:
            st.catProjectile?-.28:Math.sin(st.catTime*.5)*.035;
          nativeSiegeAdvanceAssault(dt);
          nativeSiegeTowerUpdate(dt);
          nativeSiegeTowerCollapseStep(dt);
          // React only to actual living attacker positions and breached gate.
          // New orders run through G5.4 setDestination, never teleport a unit.
          if(nativeSiegeDoctrineV27)
            KTKSiegeDefenderDoctrineV27.update(nativeSiegeDoctrineV27,{
              gateOpen:nativeSiegeGateOpen,gateHp:st.gateHp,
              towerCrossed:st.towerCrossed,towerAssigned:st.towerAssigned
            });
          if(nativeSiegeRouteWatchV28)
            KTKSiegeRouteWatchV28.update(nativeSiegeRouteWatchV28);
          const attackers=meadowBattleState.soldiers.filter(u=>u.alive&&u.hp>0&&
            u.team==='blue'&&Math.abs(u.x)<28&&u.z>4).length;
          const defenders=meadowBattleState.soldiers.filter(u=>u.alive&&u.hp>0&&
            u.team==='red'&&Math.abs(u.x)<28&&u.z>4).length;
          if((nativeSiegeGateOpen||st.towerCrossed>=2)&&
              attackers>0&&attackers>defenders){
            st.captureTime+=dt;
            if(st.captureTime>=15&&!st.win){
              st.win=true;
              meadowBattleState.winner='blue'; // Authentic living-position capture.
              document.getElementById('native-siege-notice').textContent=
               '🏆 KALE ELE GEÇİRİLDİ • 15 sn gerçek G5.4 asker üstünlüğü';
            }
          }else{
            if(st.captureTime>0)st.captureResets++;
            st.captureTime=0;
          }
          st.captureHeld=Math.min(15,st.captureTime);
          const stats=document.getElementById('native-siege-stats');
          // WebGL CPU budget: HUD text diff at most 4 times per game-second,
          // while all physical G5.4 actors and victory run each real sim frame.
          if(st.lastHudTextAt===undefined||
             meadowBattleState.elapsed-st.lastHudTextAt>=.25){
            st.lastHudTextAt=meadowBattleState.elapsed;
            syncKissSiegePresentation(st,attackers,defenders);
             syncKissSiegeAssault(st);
             const tech=document.getElementById('kiss-siege-tech');
             const showTech=document.body.classList.contains('ktk-kiss-debug');
             tech.hidden=!showTech;
           if(showTech&&tech.open&&armyTacticalOpen&&kissArmyView==='intel')stats.textContent='Kapı: '+st.gateHp+'/600 HP'+
            ' • Koçbaşı: '+st.ramHp+'/340 • Mürettebat: '+st.ramCrew+
            ' • Mancınık: '+st.catHp+'/280 • Mürettebat: '+st.catCrew+
            ' • Koç darbesi: '+st.ramHits+' • Taş isabeti: '+st.catHits+
            ' • Kırmızı tüfek: '+st.defenderHits+'/'+st.defenderShots+
            ' • Kalan savunucu tüfekçi: '+meadowBattleState.soldiers.filter(
              u=>u.alive&&u.hp>0&&u.team==='red'&&u.type==='musket').length+
            ' • İç avlu: '+attackers+' mavi / '+defenders+' kırmızı'+
            ' • Hakimiyet: '+st.captureHeld.toFixed(1)+'/15 sn'+
            ' • Hakimiyet sıfırlama: '+st.captureResets+
            ' • Taarruz: '+st.assaultPhase+
            ' • Yol tekrar denemesi: '+st.assaultWatchdogReplans+
            ' • Mancınık taş: '+st.catLaunches+' atış / '+
              st.catHits+' kapı / '+st.catBlocked+' engel'+
            ' • Kuşatma kulesi: '+(st.towerDestroyed?'YIKILDI':
              st.towerDeployed?'SURA DAYANDI':
              st.towerAssigned?'İLERLİYOR':'F6 BEKLİYOR')+
            ' • Kule HP: '+st.towerHp+'/400'+
            ' • Savunucu kule isabeti: '+st.towerDefenderHits+
            ' • Kule kılıçlıları: '+st.towerCrew+
            ' • Üst geçit: '+st.towerCrossed+'/'+st.towerBoarded+
            ' • Güvenli iniş: '+st.towerFallsLanded+'/'+st.towerFallsStarted;
          }
          window.ktkNativeSiegeMapStatus=()=>({nativeOriginalG54Army:true,
            nativeOriginalKrunkerFPSMovement:true,realSoldiers:meadowBattleState.soldiers.length,
            nativeOriginalWeaponAndCamera:true,gateHp:st.gateHp,gateOpen:nativeSiegeGateOpen,
            ramCrew:st.ramCrew,catapultCrew:st.catCrew,
            ramZ:nativeSiegeRam.position.z,catapultReloadSeconds:st.catTime,
            ramHits:st.ramHits,catapultHits:st.catHits,done:st.win,
            catapultLaunches:st.catLaunches,
            catapultBlocks:st.catBlocked,catapultMisses:st.catMisses,
            catapultLastImpact:st.catLastImpactKind,
            catapultWorldMatrixSyncs:st.catMatrixSyncs,
            ramHp:st.ramHp,catapultHp:st.catHp,
            nativeRedMusketEquipmentShots:st.defenderShots,
            actualEquipmentHits:st.defenderHits,
            equipmentShotDamage:st.defenderDamage,
            defenderBlockedShots:st.defenderBlocked,
            defenderMisses:st.defenderMisses,
            survivingOriginalRedMusketeers:meadowBattleState.soldiers.filter(
              u=>u.alive&&u.hp>0&&u.team==='red'&&u.type==='musket').length,
            defenderEquipmentFireAfterBreach:!nativeSiegeGateOpen||
              st.towerHp>0,
            ramPhysicalRubbleHeight:nativeSiegeRamCollision.maxY,
            catapultPhysicalRubbleHeight:nativeSiegeCatapultCollision.maxY,
            ramActualHeadContacts:st.ramStrikeVerified,
            ramDestroyed:st.ramDestroyed,catapultDestroyed:st.catDestroyed,
            towerAssigned:st.towerAssigned,towerDeployed:st.towerDeployed,
            towerCrew:st.towerCrew,towerHp:st.towerHp,
            towerDestroyed:st.towerDestroyed,
            towerCounterfireShots:st.towerDefenderShots,
            towerCounterfireHits:st.towerDefenderHits,
            towerCounterfireDamage:st.towerDefenderDamage,
            towerFallsStarted:st.towerFallsStarted,
            towerFallsLanded:st.towerFallsLanded,
            towerLandingStaggers:st.towerSafetyLandingStaggers,
            towerFallingSoldiers:[...st.towerFallers.values()].map(w=>({
              id:w.id,x:w.x,y:w.y,z:w.z,vy:w.vy})),
            towerBridgeOpen:nativeSiegeTowerBridge.visible,
            towerRampEnabled:castleMapData.ramps.includes(nativeSiegeTowerRamps[0]),
            realNativeTowerBoarded:st.towerBoarded,
            realNativeTowerCrossed:st.towerCrossed,
            realNativeClimbers:[...st.towerClimbers.values()].map(w=>
              ({id:w.id,x:w.x,y:w.y,z:w.z,stage:w.stage})),
            originalG54PlayerClimbRampEnabled:st.towerDeployed,
            actualNativeG54MusketCooldown:15,originalGameEquipmentCollision:true,
            assaultPhase:st.assaultPhase,assaultOrders:st.assaultOrders,
            assaultFailed:st.assaultFailed,
            assaultPlans:Object.fromEntries(Object.entries(st.assaultPlans).map(
              ([k,v])=>[k,{...v,goal:{...v.goal}}])),
            captureHeldSeconds:st.captureHeld,
            captureProgressResets:st.captureResets,
            depthEvidence:siegeDepthSnapshot(meadowBattleState.soldiers,st,nativeSiegeGateOpen),
            nativeRouteWatchdogReplans:st.assaultWatchdogReplans,
            actualCrewOrders:st.actualCrewOrders,failedCrewOrders:st.failedCrewOrders,
            ramCrewAssigned:st.ramCrewAssigned,catCrewAssigned:st.catCrewAssigned,
            blockedRealG54WallCrossings:nativeSiegeWallBlocks,
            nativePikeGoal:meadowBattleState.squads.find(s=>s.team==='blue'&&s.type==='pike')?.routeGoal||null,
            nativeBowGoal:meadowBattleState.squads.find(s=>s.team==='blue'&&s.type==='bow')?.routeGoal||null,
            castleAreaFactor:nativeSiegeExpansionV25.castleAreaFactor,
            mapAreaFactor:nativeSiegeExpansionV25.mapAreaFactor,
            defenderInsideAtSpawn:nativeSiegeDeploymentEvidence?.redInside,
            attackerOutsideAtSpawn:nativeSiegeDeploymentEvidence?.blueOutside,
            playerOutsideAtSpawn:nativeSiegeDeploymentEvidence?.playerOutside,
            distinctSiegeRuntime:false,noStandaloneSiegeEngine:true});
        }
        document.getElementById('native-siege-assault-order').addEventListener('click',()=>{
          if(!nativeSiegeEquipment||!nativeSiegeGateOpen)return;
          const ok=nativeSiegeLaunchAssault(true);
          document.getElementById('native-siege-notice').textContent=ok?
            'Gerçek mızrakçı/kılıçlı bölükleri iç avlu rotasına yeniden çağrıldı.':
            'Taarruz emri reddedildi; asker, menzil veya yol uygun değil.';
        });
        document.getElementById('native-siege-tower-order').addEventListener('click',()=>{
          const st=nativeSiegeEquipment;
          if(!st||st.towerDestroyed||st.towerHp<=0)return;
          const z=nativeSiegeTower.position.z-2.5;
          const ok=nativeSiegeOrderCrew('sword',20,z,'tower');
          st.towerAssigned=ok;
          if(ok){st.towerGoal={x:20,z};st.towerManualOverride=false;
            st.towerReplanSeconds=2.3;st.actualCrewOrders++;
          }else st.failedCrewOrders++;
          document.getElementById('native-siege-notice').textContent=ok?
            'Gerçek G5.4 kılıçlı bölüğü kuşatma kulesini sura götürüyor.':
            'Kule emri reddedildi, gerçek G5.4 rota/asker durumunu kontrol et.';
        });
        document.getElementById('native-siege-ram-order').addEventListener('click',()=>{
          const st=nativeSiegeEquipment;if(!st)return;
          st.ramCrewAssigned=nativeSiegeOrderCrew('pike',0,nativeSiegeRam.position.z-6.5);
          if(st.ramCrewAssigned){
            st.lastRamCommand={x:0,z:nativeSiegeRam.position.z-6.5};
            st.actualCrewOrders++;
          }else st.failedCrewOrders++;
          document.getElementById('native-siege-notice').textContent=st.ramCrewAssigned?
            'Gerçek G5.4 mızrakçı bölüğü koçbaşına gidiyor.':'Native emir reddedildi.';
        });
        document.getElementById('native-siege-cat-order').addEventListener('click',()=>{
          const st=nativeSiegeEquipment;if(!st)return;
          st.catCrewAssigned=nativeSiegeOrderCrew('bow',-22,-79);
          if(st.catCrewAssigned){
            st.lastCatCommand={x:-22,z:-79};st.actualCrewOrders++;
          }else st.failedCrewOrders++;
          document.getElementById('native-siege-notice').textContent=st.catCrewAssigned?
            'Gerçek G5.4 okçu bölüğü mancınığa gidiyor.':'Native emir reddedildi.';
        });

        function arenaSpawnPool(preferWall=false) {
            if(arenaMap==='meadow'){
                const source=preferWall?meadowSpec.rangedSpawns:meadowSpec.courtyardSpawns;
                return source.map(p=>new THREE.Vector3(p[0],p[1],p[2]));
            }
            return preferWall?RAMPART_SPAWNS:COURTYARD_SPAWNS;
        }
        const bots = [];
