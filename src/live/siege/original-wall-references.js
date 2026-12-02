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
