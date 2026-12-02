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
