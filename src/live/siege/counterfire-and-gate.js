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
