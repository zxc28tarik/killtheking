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
