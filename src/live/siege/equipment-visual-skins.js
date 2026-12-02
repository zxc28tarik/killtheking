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
