        function finishArmyTacticalReturn(){
            if(!armyTacticalOpen)return;
            clearPlayerCombatInput();
            kissArmyReturning=false;kissArmyReturnMessage.hidden=true;
            armyTacticalOpen=false;armyTacticalOverlay.classList.add('hidden');
        }
        function failArmyTacticalReturn(){
            if(!armyTacticalOpen||!kissArmyReturning)return;
            kissArmyReturning=false;
            setHudText(kissArmyReturnMessage,'Fare kontrolü alınamadı. Oyuna dön düğmesine tekrar tıkla.');
            kissArmyReturnMessage.hidden=false;
        }
        function closeArmyTacticalMap(){
            if(!armyTacticalOpen||kissArmyReturning)return;
            if(!meadowBattleMode||arenaMatch.phase!=='playing'){finishArmyTacticalReturn();return;}
            clearPlayerCombatInput();
            if(document.pointerLockElement===canvas){finishArmyTacticalReturn();return;}
            kissArmyReturning=true;
            setHudText(kissArmyReturnMessage,'Fare kontrolü geri alınıyor…');
            kissArmyReturnMessage.hidden=false;
            try{
                if(!canvas.requestPointerLock){failArmyTacticalReturn();return;}
                const result=canvas.requestPointerLock();
                if(result&&typeof result.catch==='function')result.catch(failArmyTacticalReturn);
            }catch(error){failArmyTacticalReturn();}
        }
        document.addEventListener('pointerlockerror',failArmyTacticalReturn);
        function openArmyTacticalMap(view='map'){
            if(!meadowBattleMode||!meadowBattleState||arenaMatch.phase!=='playing')return;
            if(!['commands','map','intel'].includes(view))view='map';
            if(!nativeSiegeMode&&!armyTacticalOpen){
                armyMapAction='destination';kissMapAdvanced.open=false;kissMapFormation.open=false;
                mapActionButtons.forEach(b=>b.classList.toggle('selected',b.dataset.armyMapAction==='destination'));
            }
            armyTacticalOpen=true;armyTacticalOverlay.classList.remove('hidden');
            kissArmyReturning=false;kissArmyReturnMessage.hidden=true;
            for(const code in keys)if(keys[code])kissArmyBlockedKeys.add(code);
            clearPlayerCombatInput();
            activeWeaponSwing=null;
            armyMapMessage.textContent='Savaş devam ediyor. Hedef noktası, bakış yönü veya düşman bölüğü seç.';
            if(document.pointerLockElement===canvas&&document.exitPointerLock)
                document.exitPointerLock();
            setKissArmyView(view);
        }
        document.getElementById('army-open-map').addEventListener('click',()=>openArmyTacticalMap());
        document.getElementById('army-map-close').addEventListener('click',closeArmyTacticalMap);
        document.getElementById('army-map-clear-waypoints').addEventListener('click',()=>{
            if(!meadowBattleState)return;
            if(ArenaArmyBattle.clearWaypoints(meadowBattleState,meadowBattleState.playerSquadId)){
                armyMapMessage.textContent='Bekleyen yol noktaları silindi; mevcut hedef korunuyor.';
                refreshMeadowArmyHud();
            }
        });
        document.getElementById('army-map-clear-facing').addEventListener('click',()=>{
            if(ArenaArmyBattle.clearFacing(meadowBattleState,meadowBattleState.playerSquadId)){
                armyMapMessage.textContent='Bakış kilidi kaldırıldı.';drawArmyTacticalMap();
            }
        });
        mapActionButtons.forEach(btn=>btn.addEventListener('click',()=>{
            armyMapAction=btn.dataset.armyMapAction;
            mapActionButtons.forEach(b=>b.classList.toggle('selected',b===btn));
        }));
        document.querySelectorAll('[data-army-map-zoom]').forEach(btn=>btn.addEventListener('click',()=>{
            armyMapZoom=Number(btn.dataset.armyMapZoom);drawArmyTacticalMap();
        }));
        document.getElementById('army-frontage-minus').addEventListener('click',()=>setArmyFrontage(-1));
        document.getElementById('army-frontage-plus').addEventListener('click',()=>setArmyFrontage(1));
        document.querySelectorAll('[data-army-depth]').forEach(btn=>btn.addEventListener('click',()=>setArmyDepth(Number(btn.dataset.armyDepth))));
        armyTacticalCanvas.addEventListener('click',e=>{
            if(!armyTacticalOpen||!meadowBattleState)return;
            const rect=armyTacticalCanvas.getBoundingClientRect();
            const pos=armyMapWorld((e.clientX-rect.left)*armyTacticalCanvas.width/rect.width,
                (e.clientY-rect.top)*armyTacticalCanvas.height/rect.height);
            const id=meadowBattleState.playerSquadId;
            let ok=false;
            const own=currentSquad();
            if(!own||!own.alive){setHudText(armyMapMessage,'Birlik kalmadı.');return;}
            if(armyMapAction==='enemy'){
                const enemy=meadowBattleState.squads.filter(s=>s.team==='red'&&s.alive>0)
                    .sort((a,b)=>Math.hypot(a.x-pos.x,a.z-pos.z)-Math.hypot(b.x-pos.x,b.z-pos.z))[0];
                const scale=armyTacticalCanvas.width/(2*armyMapZoom);
                if(enemy&&Math.hypot(enemy.x-pos.x,enemy.z-pos.z)*scale<=18){
                    ok=ArenaArmyBattle.setTargetSquad(meadowBattleState,id,enemy.id);
                    armyMapMessage.textContent=ok?'Hedef düşman: '+enemy.name:'Bu birlik hedeflenemiyor.';
                }else armyMapMessage.textContent='Kırmızı birliğin simgesine tıkla.';
            }else{
                ok=armyMapAction==='destination'? 
                    ArenaArmyBattle.setDestination(meadowBattleState,id,pos.x,pos.z):
                    armyMapAction==='waypoint'?
                    ArenaArmyBattle.appendWaypoint(meadowBattleState,id,pos.x,pos.z):
                    ArenaArmyBattle.setFacing(meadowBattleState,id,pos.x,pos.z);
                const label=armyMapAction==='destination'?'Yeni hedef: ':
                    armyMapAction==='waypoint'?'Sıraya eklendi: ':'Bakış yönü: ';
                armyMapMessage.textContent=ok?label+Math.round(pos.x)+', '+Math.round(pos.z):
                    ArenaArmyBattle.describeMapRejection(meadowBattleState,id,armyMapAction,pos.x,pos.z);
            }
            if(ok){meadowArmySelectedOrder=currentSquad().order;refreshMeadowArmyHud();}
            else drawArmyTacticalMap();
        });
        armySpacingButtons.forEach(b=>b.addEventListener('click',()=>setArmySpacing(Number(b.dataset.armySpacing))));
        armyOrderButtons.forEach(b=>b.addEventListener('click',()=>{
            if(b.dataset.armyOrder==='position')openArmyTacticalMap();
            else issuePlayerOrder(b.dataset.armyOrder);
        }));
        armyFormationButtons.forEach(b=>b.addEventListener('click',()=>changeArmyFormation(b.dataset.armyFormation)));
        armyFireButtons.forEach(b=>b.addEventListener('click',()=>changeArmyFire(b.dataset.armyFire)));

