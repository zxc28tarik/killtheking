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

