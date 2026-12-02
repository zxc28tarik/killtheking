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
