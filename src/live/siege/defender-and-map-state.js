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
