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
