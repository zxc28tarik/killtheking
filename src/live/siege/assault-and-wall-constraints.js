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
