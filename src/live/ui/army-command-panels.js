        // ============================================================================
        // 10. INPUT LISTENERS & POINTER LOCK
        // ============================================================================
        const matchResultsOverlay = document.getElementById('match-results-overlay');
        const matchResultsTable = document.getElementById('match-results-table');
        const matchWinnerTitle = document.getElementById('match-winner-title');
        const matchDurationLabel = document.getElementById('match-duration-label');
        const liveScoreboardOverlay = document.getElementById('match-live-scoreboard');
        const liveScoreboardTable = document.getElementById('match-live-table');
        const nativeSiegePanel=document.getElementById('native-siege-panel');
        const armyBattleHud = document.getElementById('meadow-army-hud');
        // AK-NATIVE-08: siege MAP-only compact HUD. The underlying original
        // G5.4 orders/camera/weapon controls are untouched. F10 opens both
        // original command panels, including every original button, in place.
        const KTKNativeSiegeHud=(()=>{
          const siege=document.getElementById('native-siege-panel');
          const army=document.getElementById('meadow-army-hud');
          const style=document.createElement('style');
          style.textContent=`
            #native-siege-panel.ktk-siege-slim {width:min(286px,95vw)!important;
              max-height:min(28vh,160px)!important;overflow:hidden!important;padding:9px!important;}
            #native-siege-panel.ktk-siege-slim > :not(.ktk-siege-title):not(.ktk-siege-summary){display:none!important;}
            #native-siege-panel .ktk-siege-title {display:flex;align-items:center;gap:6px;justify-content:space-between;}
            #native-siege-panel .ktk-siege-summary {margin-top:5px;color:#d1fae5;line-height:1.4;}
            #native-siege-panel:not(.ktk-siege-slim) .ktk-siege-summary{display:none!important;}
            #meadow-army-hud.ktk-siege-slim{max-width:min(330px,93vw)!important;
              max-height:min(24vh,156px)!important;overflow:hidden!important;padding:8px!important;top:166px!important;bottom:auto!important;}
            #meadow-army-hud.ktk-siege-slim #meadow-army-own-status{
              max-height:2.65em;overflow:hidden;font-size:11px;line-height:1.32;}
            #meadow-army-hud.ktk-siege-slim details{display:none!important;}
            #native-siege-panel .ktk-siege-toggle,#meadow-army-hud .ktk-siege-toggle{
              cursor:pointer;border:1px solid #fbbf24;border-radius:5px;
              background:#291d08;color:#fef3c7;padding:3px 6px;font-size:11px;white-space:nowrap;}
            @media(max-width:740px){#native-siege-panel.ktk-siege-slim{
              top:60px!important;max-height:100px!important;font-size:10px!important;}
              #meadow-army-hud.ktk-siege-slim{top:166px!important;bottom:auto!important;max-height:110px!important;}}
          `;
          document.head.appendChild(style);
          const title=siege.firstElementChild;
          title.classList.add('ktk-siege-title');
          const summary=document.createElement('div');
          summary.className='ktk-siege-summary';
          summary.setAttribute('role','status');
          const mission=document.createElement('div');
          mission.id='kiss-siege-mission';mission.textContent='Kaleye giriş aç · Kapı 600/600';
          const progress=document.createElement('progress');
          progress.id='kiss-siege-progress';progress.max=15;progress.value=0;progress.hidden=true;progress.setAttribute('aria-label','Avlu hâkimiyeti');
          const event=document.createElement('div');
          event.id='kiss-siege-event';event.hidden=true;event.setAttribute('role','status');
          summary.append(mission,progress,event);
          title.after(summary);
          const toggle=document.createElement('button');
          toggle.type='button';toggle.className='ktk-siege-toggle';
          toggle.setAttribute('aria-label','Kuşatma ve ordu emir panellerini aç veya kapat');
          title.appendChild(toggle);
          const armyTitle=army.firstElementChild;
          armyTitle.style.display='flex';armyTitle.style.alignItems='center';
          armyTitle.style.justifyContent='space-between';
          const armyToggle=document.createElement('button');
          armyToggle.type='button';armyToggle.className='ktk-siege-toggle';
          armyToggle.setAttribute('aria-label','G5.4 emirleri ve kuşatma detayları');
          armyTitle.appendChild(armyToggle);
          let slim=true;
          const sync=()=>{
            siege.classList.toggle('ktk-siege-slim',nativeSiegeMode&&slim);
            army.classList.toggle('ktk-siege-slim',meadowBattleMode&&slim);
            toggle.textContent='F10 · Emirler';
            armyToggle.textContent=slim?'F10 · Emirler':'F10 · Küçült';
            toggle.setAttribute('aria-expanded',String(!slim));
            armyToggle.setAttribute('aria-expanded',String(!slim));
          };
          const setMode=on=>{
            if(meadowBattleMode){slim=true;army.querySelectorAll('details').forEach(d=>d.open=false);}
            sync();
          };
          const flip=()=>{if(!meadowBattleMode)return;openArmyTacticalMap('commands');};
          toggle.addEventListener('click',flip);
          armyToggle.addEventListener('click',()=>{if(meadowBattleMode&&!nativeSiegeMode)openMeadowCommandMenu();else flip();});
          return {setMode,flip,summary,mission,progress,event,expanded:()=>!slim};
        })();

        const armyBattleHudRows = document.getElementById('meadow-army-hud-rows');
        const armyOrderButtons=[...document.querySelectorAll('[data-army-order]')];
        const armyFormationButtons=[...document.querySelectorAll('[data-army-formation]')];
        const armyFireButtons=[...document.querySelectorAll('[data-army-fire]')];
        const armySpacingButtons=[...document.querySelectorAll('[data-army-spacing]')];
        const armyTacticalOverlay=document.getElementById('army-tactical-overlay');
        const armyTacticalCanvas=document.getElementById('army-tactical-canvas');
        const armyMapMessage=document.getElementById('army-map-message');
        const armyMapProgress=document.getElementById('army-command-progress');
        const mapActionButtons=[...document.querySelectorAll('[data-army-map-action]')];
        let armyTacticalOpen=false,armyMapAction='destination',armyMapZoom=240;
        let kissArmyView='map',kissArmyReturning=false;
        const kissArmyBlockedKeys=new Set();
        const kissArmyIntelView=document.getElementById('kiss-army-intel-view');
        const kissArmyReturnMessage=document.getElementById('kiss-army-return-message');
        const kissArmyOrders=document.getElementById('kiss-army-orders');
        const kissArmyIntel=document.getElementById('kiss-army-intel');
        const kissArmyDiagnostics=document.getElementById('kiss-army-diagnostics');
        const kissArmyCommandView=document.getElementById('kiss-army-command-view');
        const kissArmyMapView=document.getElementById('kiss-army-map-view');
        const kissArmyTabs=document.getElementById('kiss-army-tabs');
        const kissMapAdvanced=document.getElementById('kiss-map-advanced');
        const kissMapFormation=document.getElementById('kiss-map-formation');
        function syncKissMeadowMode(){
            const meadow=meadowBattleMode&&!nativeSiegeMode;
            const siege=meadowBattleMode&&nativeSiegeMode;
            armyTacticalOverlay.classList.toggle('ktk-kiss-siege',siege);
            armyBattleHud.classList.toggle('ktk-kiss-siege-hud',siege);
            armyTacticalOverlay.classList.toggle('ktk-kiss-meadow',meadow);
            armyBattleHud.classList.toggle('ktk-kiss-meadow-hud',meadow);
            kissArmyTabs.hidden=!meadowBattleMode;
            const siegeCommands=document.getElementById('kiss-siege-commands'),siegeTech=document.getElementById('kiss-siege-tech');
            if(siege){kissArmyCommandView.prepend(siegeCommands);kissArmyIntelView.append(siegeTech);}
            else{nativeSiegePanel.append(siegeCommands,siegeTech);}
            siegeCommands.hidden=!siege;siegeTech.hidden=true;siegeTech.open=false;
            if(siege&&nativeSiegeEquipment){syncKissSiegeAssault(nativeSiegeEquipment);syncKissSiegePresentation(nativeSiegeEquipment,0,0,true);}
            document.getElementById('kiss-army-legend').hidden=!meadowBattleMode;
            document.getElementById('kiss-siege-map-key').hidden=!siege;
            const zooms=[...document.querySelectorAll('[data-army-map-zoom]')];
            const zoomValues=siege?[80,160,312]:[240,420,785];
            const zoomLabels=siege?['Kale','Çevre','Tüm alan']:['Yakın','Orta','Tüm meydan'];
            zooms.forEach((button,i)=>{button.dataset.armyMapZoom=String(zoomValues[i]);setHudText(button,zoomLabels[i]);});
            if(siege)armyMapZoom=80;
            setHudText(document.getElementById('kiss-army-hud-title'),meadow?'MEYDAN · BİRLİĞİN':'MAVİ · SALDIRI BİRLİĞİN');
            kissArmyReturning=false;kissArmyReturnMessage.hidden=true;kissArmyBlockedKeys.clear();
            document.getElementById('kiss-meadow-map-hint').hidden=!meadowBattleMode;
            const mount=meadowBattleMode?kissArmyCommandView:armyBattleHud;
            if(kissArmyOrders.parentNode!==mount)mount.append(kissArmyOrders,kissArmyIntel);
            const intelMount=meadowBattleMode?kissArmyIntelView:armyBattleHud;
            if(kissArmyIntel.parentNode!==intelMount)intelMount.append(kissArmyIntel);
            kissArmyOrders.open=meadowBattleMode;
            kissArmyIntel.open=meadowBattleMode;
            kissMapAdvanced.open=!meadow;
            kissMapFormation.open=!meadow;
            setKissArmyView('map');
        }
        function setKissArmyView(view){
            kissArmyView=view;
            kissArmyCommandView.hidden=view!=='commands';
            kissArmyMapView.hidden=view!=='map';
            kissArmyIntelView.hidden=view!=='intel';
            document.getElementById('kiss-army-dialog-title').textContent=view==='commands'?(nativeSiegeMode?'Kuşatma ve kişisel bölük emirleri':'Birliğine emir ver'):view==='intel'?'Birlik durumu':'Taktik harita · Senin birliğin';
            document.getElementById('kiss-army-tab-intel').setAttribute('aria-pressed',String(view==='intel'));
            document.getElementById('kiss-army-tab-orders').setAttribute('aria-pressed',String(view==='commands'));
            document.getElementById('kiss-army-tab-map').setAttribute('aria-pressed',String(view==='map'));
            if(view==='commands'){kissArmyOrders.open=true;refreshMeadowArmyHud();if(nativeSiegeMode&&nativeSiegeEquipment){syncKissSiegeAssault(nativeSiegeEquipment);for(const v of kissSiegeVehicleStates(nativeSiegeEquipment,nativeSiegeGateOpen)){const card=document.querySelector('[data-kiss-vehicle="'+v.key+'"]');card.querySelector('progress').value=v.hp;setHudText(card.querySelector('[data-kiss-hp]'),Math.round(v.hp)+'/'+v.max);setHudText(card.querySelector('[data-kiss-state]'),v.status+' · '+v.crew+' asker');}}}
            else if(view==='intel'){kissArmyIntel.open=true;refreshMeadowArmyHud();}
            else if(armyTacticalOpen)refreshMeadowArmyHud();
        }
        function openMeadowCommandMenu(){
            if(!meadowBattleMode||nativeSiegeMode||!meadowBattleState||arenaMatch.phase!=='playing')return;
            openArmyTacticalMap('commands');
        }
        document.getElementById('kiss-army-tab-orders').addEventListener('click',()=>setKissArmyView('commands'));
        document.getElementById('kiss-army-tab-map').addEventListener('click',()=>setKissArmyView('map'));
        document.getElementById('kiss-army-tab-intel').addEventListener('click',()=>setKissArmyView('intel'));
        kissArmyIntel.addEventListener('toggle',()=>{if(kissArmyIntel.open&&armyTacticalOpen&&kissArmyView==='intel')refreshMeadowArmyHud();});
        kissMapAdvanced.addEventListener('toggle',()=>{
            if(!nativeSiegeMode&&!kissMapAdvanced.open&&armyMapAction!=='destination'){
                armyMapAction='destination';mapActionButtons.forEach(b=>b.classList.toggle('selected',b.dataset.armyMapAction==='destination'));
                setHudText(armyMapMessage,'Haritaya tıklayarak hedef seç.');
            }
        });

