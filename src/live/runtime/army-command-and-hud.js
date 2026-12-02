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

        const armyBattleOwnLabel=document.getElementById('meadow-army-own-name');
        const armyBattleOwnStatus=document.getElementById('meadow-army-own-status');
        function currentSquad(){
            return meadowBattleState?.squads[meadowBattleState.playerSquadId]||null;
        }
        function canUsePersonalCommands(report=false){
            if(!meadowBattleMode||!meadowBattleState||arenaMatch.phase!=='playing')return false;
            if(ArenaArmyBattle.personalCommandAvailable(meadowBattleState))return true;
            if(report)addScorePopup('Birliğin yok oldu · Bireysel savaş sürüyor','text-amber-300');
            return false;
        }
        function issuePlayerOrder(order){
            if(!canUsePersonalCommands(true))return false;
            const ok=ArenaArmyBattle.issueOrder(meadowBattleState,meadowBattleState.playerSquadId,order);
            if(ok){meadowArmySelectedOrder=order;refreshMeadowArmyHud();}
            return ok;
        }
        function changeArmyFormation(formation){
            if(!canUsePersonalCommands(true))return false;
            const ok=ArenaArmyBattle.setFormation(meadowBattleState,meadowBattleState.playerSquadId,formation);
            if(ok)refreshMeadowArmyHud();
            return ok;
        }
        function changeArmyFire(mode){
            if(!canUsePersonalCommands(true))return false;
            const ok=ArenaArmyBattle.setFireMode(meadowBattleState,meadowBattleState.playerSquadId,mode);
            if(ok)refreshMeadowArmyHud();
            return ok;
        }
        function setArmyFrontage(delta){
            if(!canUsePersonalCommands(true))return false;
            const s=currentSquad();if(!s)return false;
            const value=Math.min(s.startCount,Math.max(2,(s.frontage||
                (s.formation==='line'?12:s.formation==='shield'?10:s.formation==='column'?3:6))+delta));
            const ok=ArenaArmyBattle.setFrontage(meadowBattleState,s.id,value);
            if(ok){refreshMeadowArmyHud();}return ok;
        }
        function setArmyDepth(value){
            if(!canUsePersonalCommands(true))return false;
            const s=currentSquad();if(!s)return false;
            const ok=ArenaArmyBattle.setDepthScale(meadowBattleState,s.id,value);
            if(ok){refreshMeadowArmyHud();}return ok;
        }
        function setArmySpacing(value){
            if(!canUsePersonalCommands(true))return false;
            const ok=ArenaArmyBattle.setSpacing(meadowBattleState,meadowBattleState.playerSquadId,value);
            if(ok)refreshMeadowArmyHud();
            return ok;
        }
        // Operational top-down map: x points right, positive z points down.
        // Coordinates are round-tripped exactly; a click never assigns AI squads.
        function armyMapWorld(px,py){
            const size=armyTacticalCanvas.width,scale=armyMapZoom*2/size;
            return {x:(px-size/2)*scale,z:(py-size/2)*scale};
        }
        function armyMapCanvas(x,z){
            const size=armyTacticalCanvas.width,scale=size/(2*armyMapZoom);
            return {x:size/2+x*scale,y:size/2+z*scale};
        }
        function drawKissSiegeMap(g,w,h){
            const st=nativeSiegeEquipment;
            const a=armyMapCanvas(-28,4),b=armyMapCanvas(28,armyMapZoom);
            g.save();g.fillStyle='rgba(148,211,137,.13)';g.fillRect(a.x,a.y,b.x-a.x,b.y-a.y);
            g.strokeStyle='#9ac998';g.setLineDash([4,4]);g.strokeRect(a.x,a.y,b.x-a.x,b.y-a.y);g.setLineDash([]);
            const gate=armyMapCanvas((nativeSiegeGateBox.minX+nativeSiegeGateBox.maxX)/2,(nativeSiegeGateBox.minZ+nativeSiegeGateBox.maxZ)/2);
            const markers=[
              {p:gate,label:nativeSiegeGateOpen?'Kapı açık':'Kapı',symbol:'◇',color:nativeSiegeGateOpen?'#b6e4a0':'#f8d68a',dx:0,dy:-11},
              {p:armyMapCanvas(nativeSiegeTower.position.x,nativeSiegeTower.position.z),label:'Kule',symbol:'▣',color:st.towerDestroyed?'#a9aaa6':'#f8d68a',dx:9,dy:11},
              {p:armyMapCanvas(nativeSiegeRam.position.x,nativeSiegeRam.position.z),label:'Koç',symbol:'━',color:st.ramDestroyed?'#a9aaa6':'#f8d68a',dx:8,dy:17},
              {p:armyMapCanvas(nativeSiegeCatapult.position.x,nativeSiegeCatapult.position.z),label:'Mancınık',symbol:'◉',color:st.catDestroyed?'#a9aaa6':'#f8d68a',dx:-8,dy:14}
            ];
            for(const m of markers){
              if(m.p.x<0||m.p.y<0||m.p.x>w||m.p.y>h)continue;
              g.font='bold 14px sans-serif';g.textAlign='center';g.strokeStyle='#12221c';g.lineWidth=3;
              g.strokeText(m.symbol,m.p.x,m.p.y+5);g.fillStyle=m.color;g.fillText(m.symbol,m.p.x,m.p.y+5);
              g.font='bold 10px sans-serif';g.strokeText(m.label,m.p.x+m.dx,m.p.y+m.dy);g.fillText(m.label,m.p.x+m.dx,m.p.y+m.dy);
            }
            g.restore();
        }
        function drawArmyTacticalMap(){
            if(!armyTacticalOpen||!meadowBattleState||kissArmyView!=='map')return;
            const g=armyTacticalCanvas.getContext('2d');
            if(!g)return;
            const w=armyTacticalCanvas.width,h=armyTacticalCanvas.height;
            g.clearRect(0,0,w,h);g.fillStyle='#23402f';g.fillRect(0,0,w,h);
            g.strokeStyle='rgba(202,226,188,.17)';g.lineWidth=1;
            const step=50;
            for(let v=-Math.floor(armyMapZoom/step)*step;v<=armyMapZoom;v+=step){
                const q=armyMapCanvas(v,v);
                g.beginPath();g.moveTo(q.x,0);g.lineTo(q.x,h);g.stroke();
                g.beginPath();g.moveTo(0,q.y);g.lineTo(w,q.y);g.stroke();
            }
            for(const b of meadowBattleState.worldObstacles||[]){
                const q=armyMapCanvas(b.minX,b.minZ);
                const scale=w/(armyMapZoom*2);
                g.fillStyle='rgba(169,141,91,.65)';
                g.fillRect(q.x,q.y,(b.maxX-b.minX)*scale,(b.maxZ-b.minZ)*scale);
            }
            if(nativeSiegeMode&&nativeSiegeEquipment)drawKissSiegeMap(g,w,h);
            const own=currentSquad();
            if(own&&own.alive>0&&own.order==='position'){
                const dest=armyMapCanvas(own.targetX,own.targetZ);
                const from=armyMapCanvas(own.x,own.z);
                g.strokeStyle='#fde68a';g.lineWidth=2;g.setLineDash([5,5]);
                g.beginPath();g.moveTo(from.x,from.y);
                for(const node of own.commandRoute||[]){const v=armyMapCanvas(node.x,node.z);g.lineTo(v.x,v.y);}
                g.lineTo(dest.x,dest.y);g.stroke();g.setLineDash([]);
                g.beginPath();g.arc(dest.x,dest.y,7,0,Math.PI*2);g.stroke();
                // G4.3: ordered world-space waypoints are shown as a numbered chain.
                let prev=dest;
                for(const [i,node] of (own.waypoints||[]).entries()){
                    const next=armyMapCanvas(node.x,node.z);
                    g.strokeStyle='#86efac';g.lineWidth=2;g.beginPath();
                    g.moveTo(prev.x,prev.y);g.lineTo(next.x,next.y);g.stroke();
                    g.fillStyle='#052e16';g.beginPath();g.arc(next.x,next.y,9,0,Math.PI*2);g.fill();
                    g.fillStyle='#bbf7d0';g.font='bold 11px sans-serif';
                    g.fillText(String(i+1),next.x-3,next.y+4);prev=next;
                }
            }
            for(const q of meadowBattleState.squads){
                if(q.alive<=0)continue;
                const pos=armyMapCanvas(q.x,q.z);
                g.beginPath();
                if(q.id===meadowBattleState.playerSquadId){g.moveTo(pos.x,pos.y-9);g.lineTo(pos.x+9,pos.y);g.lineTo(pos.x,pos.y+9);g.lineTo(pos.x-9,pos.y);g.closePath();}
                else if(q.team==='blue'){g.rect(pos.x-5,pos.y-5,10,10);}
                else g.arc(pos.x,pos.y,5,0,Math.PI*2);
                g.fillStyle=q.id===meadowBattleState.playerSquadId?'#fbbf24':q.team==='blue'?'#60a5fa':'#fb7185';g.fill();
                g.lineWidth=q.id===meadowBattleState.playerSquadId?2:1;g.strokeStyle='#0f172a';g.stroke();
                if(own&&own.alive>0&&own.targetSquadId===q.id&&q.team!==own.team){
                    g.strokeStyle='#fde047';g.lineWidth=3;g.beginPath();g.arc(pos.x,pos.y,11,0,Math.PI*2);g.stroke();
                }
                g.strokeStyle=g.fillStyle;g.beginPath();g.moveTo(pos.x,pos.y);
                const face=q.playerControlled&&q.lockedFacing!=null?q.lockedFacing:q.facing;
                g.lineTo(pos.x+Math.sin(face)*16,pos.y+Math.cos(face)*16);g.stroke();
            }
            // YT-06: class and living count on the existing open tactical map.
            const labelBoxes=[];
            g.save();g.font='bold 11px sans-serif';g.textAlign='center';g.textBaseline='middle';
            for(const q of [...meadowBattleState.squads].sort((a,b)=>Number(b.id===meadowBattleState.playerSquadId)-Number(a.id===meadowBattleState.playerSquadId))){
                if(q.alive<=0)continue;
                const pos=armyMapCanvas(q.x,q.z);
                if(pos.x<0||pos.x>w||pos.y<0||pos.y>h)continue;
                const label=({musket:'T',pike:'M',bow:'O',sword:'K'}[q.type]||'?')+' · '+q.alive;
                const half=g.measureText(label).width/2+3;
                const x=Math.max(half,Math.min(w-half,pos.x));
                for(const dy of [19,-19,32,-32,45,-45]){
                    const y=pos.y+dy,box={l:x-half,r:x+half,t:y-7,b:y+7};
                    if(box.t<0||box.b>h||labelBoxes.some(b=>box.l<b.r&&box.r>b.l&&box.t<b.b&&box.b>b.t))continue;
                    labelBoxes.push(box);g.strokeStyle='#13241e';g.lineWidth=3;g.strokeText(label,x,y);
                    g.fillStyle=q.id===meadowBattleState.playerSquadId?'#fbbf24':q.team==='blue'?'#bfdbfe':'#fecdd3';g.fillText(label,x,y);break;
                }
            }
            g.restore();
            const playerMarker=armyMapCanvas(player.pos.x,player.pos.z);
            g.fillStyle='#ffffff';g.beginPath();
            {const angle=-player.yaw-Math.PI/2;g.moveTo(playerMarker.x+Math.cos(angle)*7,playerMarker.y+Math.sin(angle)*7);g.lineTo(playerMarker.x+Math.cos(angle+2.4)*5,playerMarker.y+Math.sin(angle+2.4)*5);g.lineTo(playerMarker.x+Math.cos(angle-2.4)*5,playerMarker.y+Math.sin(angle-2.4)*5);g.closePath();g.strokeStyle='#111827';g.lineWidth=2;g.stroke();}
            g.fill();
            g.fillStyle='#f8fafc';g.font='12px sans-serif';
            g.fillText('Görüş ±'+armyMapZoom+' m',10,17);
        }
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

        const teamHud = document.getElementById('hud-team-score');
        const teamResults = document.getElementById('match-team-results');
        let tabScoreboardHeld = false;
        let scoreboardRefreshSeconds = 0;

        function hideLiveScoreboard() {
            tabScoreboardHeld = false;
            liveScoreboardOverlay.classList.add('hidden');
            liveScoreboardOverlay.setAttribute('aria-hidden', 'true');
        }

        let lastTeamHud = '';
        function renderTeamHUD() {
            const enabled = arenaMode === 'tdm' && !meadowBattleMode;
            teamHud.classList.toggle('hidden',!enabled);
            if (!enabled) {
                lastTeamHud = '';
                return;
            }
            const scores = ArenaTeams.scores(arenaMode,player,bots);
            const key = scores.blue+':'+scores.red;
            if (key !== lastTeamHud) {
                document.getElementById('hud-team-blue').textContent = scores.blue;
                document.getElementById('hud-team-red').textContent = scores.red;
                lastTeamHud = key;
            }
        }
        function updateTeamAppearance() {
            bots.forEach(bot => {
                const label = bot.label.firstElementChild;
                if (label) label.style.color = arenaMode !== 'tdm' ? ''
                    : botTeam(bot) === 'blue' ? '#7dd3fc' : '#fda4af';
            });
        }

        function refreshMeadowArmyHud(){
            const on=meadowBattleMode&&meadowBattleState&&arenaMatch.phase==='playing';
            armyBattleHud.classList.toggle('hidden',!on);
            if(!on)return;
            const score=ArenaArmyBattle.snapshot(meadowBattleState);
            document.getElementById('meadow-army-blue-count').textContent=score.blue;
            document.getElementById('meadow-army-red-count').textContent=score.red;
            const own=score.squads[score.playerSquadId];
            const meadowOnly=!nativeSiegeMode;
            const squad=currentSquad();
            const orderNames={follow:'Takip',hold:'Mevzi tut',advance:'İlerle',charge:'Hücum',retreat:'Çekil',flank:'Kanat',skirmish:'Taciz',position:'Hedefe git'};
            const formationNames={line:'Saf',column:'Kol',square:'Kare',wedge:'Kama',loose:'Dağınık',shield:'Kalkan duvarı'};
            setHudText(armyBattleOwnLabel,meadowOnly?own.name:'SENİN BİRLİĞİN: '+own.name);
            {
                const warning=own.alive<=own.total/4?' · Ağır kayıp':'';
                const loss=own.alive===0?'lost':own.alive<=own.total/4?'critical':'normal';
                if(armyBattleOwnStatus.dataset.yt08Loss!==loss)armyBattleOwnStatus.dataset.yt08Loss=loss;
                const fireNames={free:'Serbest atış',volley:'Toplu ateş',hold:'Ateşi kes'};
                const fire=own.fireMode?' · '+(fireNames[squad.fireMode]||own.fireMode):'';
                setHudText(armyBattleOwnStatus,own.alive===0?'0/'+own.total+' asker · Bireysel savaş sürüyor':own.alive+'/'+own.total+' asker · '+(orderNames[squad.order]||own.order)+' · '+(formationNames[squad.formation]||own.formation)+fire+warning);
            }
            const showIntel=armyTacticalOpen&&kissArmyView==='intel';
            if(showIntel){
            const blueOp=score.teamPlans.blue.operation;
            const redOp=score.teamPlans.red.operation;
            const opText=op=>!op?'komuta planı yok':({
                forming:'Cephe hazırlanıyor',pinning:'Cephe sabitleme',
                enveloping:'Kanattan kuşatma',assault:'Eşzamanlı hücum',
                direct:'Doğrudan baskı',regroup:'Saf yenileme / taktik değişimi'
            }[op.stage]||op.stage)+(op.reserveReleased?' • ihtiyat devrede':' • ihtiyat bekliyor');
            const detailedStatus=own.alive+'/'+own.total+' asker • '+own.formation+' • '+own.order+
                (own.fireMode?' • '+own.fireMode:'')+
                ' • SENİN ETKİSİZ: '+score.playerKills+
                ' • MAVİ: '+opText(blueOp)+' / KIRMIZI: '+opText(redOp)+
                ' • Savunma: '+(score.teamPlans.blue.defense?.phase==='under-attack'?'Atıcılar tehlikede':'Ortak ateş hattı')+
                ' • G5 koruma: '+['blue','red'].map(team=>{
                    const d=score.teamPlans[team].defense;
                    if(!d)return (team==='blue'?'Mavi':'Kırmızı')+' yok';
                    return (team==='blue'?'Mavi':'Kırmızı')+
                        (d.escortId!=null?' geri çekilme eskortu':' ateş hattı')+
                        (d.secondThreatId!=null?' / iki kanat tehdidi':'');
                }).join(' • ')+
                ' • Hareketli savunma: '+['blue','red'].map(team=>{
                    const d=score.teamPlans[team].defense;
                    if(!d)return (team==='blue'?'Mavi':'Kırmızı')+' hat yok';
                    const shift=d.flankShift||0;
                    return (team==='blue'?'Mavi':'Kırmızı')+' '+
                     (Math.abs(shift)<3?'merkez korunuyor':shift>0?'sağ kanada kayıyor':'sol kanada kayıyor')+
                     ' / tehdit '+(d.flankThreats||0);
                }).join(' • ')+
                ' • Kademeli çekilme: '+['blue','red'].map(team=>{
                    const w=score.teamPlans[team].withdrawal;
                    if(!w)return (team==='blue'?'Mavi':'Kırmızı')+' normal hat';
                    const phase={withdraw:'Çekilme',cover:'Artçı koruması',reform:'Saf yenileme'};
                    return (team==='blue'?'Mavi':'Kırmızı')+' '+(phase[w.stage]||w.stage)+
                        ' / '+(w.shooterIds?.length||1)+' atıcı bölük'+' / görev değişimi '+(w.guardRotations||0)+' / hedefe '+Math.round(w.distanceToRally||0)+' birim';
                }).join(' • ')+
                ' • Mavi komuta: '+(score.teamPlans.blue.intelligence?.reason||'Gözlemde')+
                ' • Kırmızı komuta: '+(score.teamPlans.red.intelligence?.reason||'Gözlemde')+
                ' • Hücum sonucu: '+['blue','red'].map(team=>{
                    const h=score.teamPlans[team].assaultHistory;
                    const last=h?.[h.length-1];
                    return (team==='blue'?'Mavi':'Kırmızı')+' '+(!last?'henüz yok':
                        ({successful:'başarılı',failed:'başarısız',contested:'çekişmeli'}[last.outcome]||last.outcome));
                }).join(' / ')+
                ' • Geri dönen destek: '+score.squads.filter(s=>s.aidReturnPost&&!s.playerControlled).length+
                ' • Görev değişimi: '+['blue','red'].map(team=>score.teamPlans[team].reassignmentHistory.length).join('/')+
                ' • Karşı hücum: '+['blue','red'].map(team=>{
                    const h=score.teamPlans[team].counterHistory;const last=h?.[h.length-1];
                    return (team==='blue'?'Mavi':'Kırmızı')+' '+(!last?'yok':
                      ({successful:'başarılı',failed:'başarısız',contested:'çekişmeli'}[last.outcome]||last.outcome));
                }).join(' / ')+
                ' • Haberleşme: '+['blue','red'].map(team=>{
                    const c=score.teamPlans[team].communications;
                    return (team==='blue'?'Mavi':'Kırmızı')+' '+c.pending.length+' yolda / '+
                        c.delivered+' ulaştı / '+c.expired+' gecikti';
                }).join(' • ')+
                ' • Destek: '+['blue','red'].map(team=>{
                    const m=score.teamPlans[team].support;
                    if(!m)return (team==='blue'?'Mavi':'Kırmızı')+' sakin';
                    const status={requested:'mesaj yolda',accepted:'destek yolda',declined:'reddedildi',
                        fulfilled:'tamamlandı',expired:'süresi doldu'}[m.status]||m.status;
                    return (team==='blue'?'Mavi':'Kırmızı')+' '+status;
                }).join(' / ');
            setHudText(kissArmyDiagnostics,detailedStatus);
            kissArmyDiagnostics.hidden=!document.body.classList.contains('ktk-kiss-debug');
            }
            armyOrderButtons.forEach(b=>b.classList.toggle('selected',b.dataset.armyOrder===currentSquad().order));
            armyFormationButtons.forEach(b=>b.classList.toggle('selected',b.dataset.armyFormation===currentSquad().formation));
            armySpacingButtons.forEach(b=>b.classList.toggle('selected',Math.abs(Number(b.dataset.armySpacing)-own.spacingScale)<.02));
            const available=ArenaArmyBattle.personalCommandAvailable(meadowBattleState);
            const commandText=available?(orderNames[squad.order]||own.order)+' · '+ArenaArmyBattle.describeCommandStatus(squad):'Birlik kalmadı · Kişisel emirler kapalı';
            if(armyTacticalOpen){
                setHudText(document.getElementById('yt06-personal-scope'),available?
                    'Sınıfına bağlı bölük: '+own.name+' · Moral %'+own.morale+' · Birlik düzeni %'+own.cohesion:
                    'Bölüğün yok oldu. Bireysel savaş devam eder.'+(nativeSiegeMode?' Kalan kuşatma görevleri ayrıca kullanılabilir.':' Komuta başka bir bölüğe geçmez.'));
                for(const b of [...armyOrderButtons,...armyFormationButtons,...armySpacingButtons,...mapActionButtons,
                    ...document.querySelectorAll('[data-army-depth],#army-frontage-minus,#army-frontage-plus,#army-map-clear-waypoints,#army-map-clear-facing')]){
                    const disabled=!available&&b.dataset.armyOrder!=='position';
                    if(b.disabled!==disabled)b.disabled=disabled;
                }
            }
            setHudText(armyMapProgress,commandText);
            document.getElementById('army-frontage-value').textContent=own.frontage||'Oto';
            document.querySelectorAll('[data-army-depth]').forEach(btn=>btn.classList.toggle('selected',Math.abs(Number(btn.dataset.armyDepth)-own.depthScale)<.02));
            if(armyTacticalOpen&&kissArmyView==='map'){
                const target=own.targetSquadId!=null?score.squads[own.targetSquadId]:null;
                setHudText(document.getElementById('yt06-map-progress'),commandText+
                    (available&&squad.order==='position'?' · Hedef: '+Math.round(own.targetX)+', '+Math.round(own.targetZ):'')+
                    (available&&target?' · Düşman: '+target.name+(target.alive?'':' (yok edildi)'):'')+
                    (available&&own.waypoints?.length?' · Bekleyen nokta: '+own.waypoints.length:'')+
                    (available&&own.lockedFacing!=null?' · Yön kilitli':'')+
                    (available&&own.transitMode?' · Geçit: sütun düzeni':''));
            }
            if(armyTacticalOpen&&kissArmyView==='map')drawArmyTacticalMap();
            document.getElementById('kiss-army-fire-group').hidden=own.type!=='musket'&&own.type!=='bow';
            armyFireButtons.forEach(b=>{
                b.classList.toggle('selected',b.dataset.armyFire===currentSquad().fireMode);
                b.disabled=!own.alive||(own.type!=='musket'&&own.type!=='bow');
            });
            if(!showIntel)return;
            armyBattleHudRows.replaceChildren();
            for(const squad of score.squads){
                const line=document.createElement('div');
                line.style.color=squad.team==='blue'?'#93c5fd':'#fda4af';
                const raw=meadowBattleState.squads[squad.id];
                const scope=ArenaArmyBattle.commandScope(meadowBattleState,raw);
                const prefix=scope==='personal'?'★ ':scope==='siege'?'Kuşatma görevi · ':'';
                line.textContent=!document.body.classList.contains('ktk-kiss-debug')?prefix+squad.name+' — '+squad.alive+'/'+squad.total+' asker'+(squad.alive?' · '+(orderNames[raw.order]||squad.order)+' · '+(formationNames[raw.formation]||squad.formation)+' · Moral %'+squad.morale+' · Düzen %'+squad.cohesion:' · Birlik yok oldu'):prefix+squad.name+' — '+squad.alive+'/'+squad.total+
                    ' • '+squad.order+' • '+squad.formation+
                    (squad.playerControlled?'':' • DİZİLİŞ: '+squad.combatPostureName)+
                    (squad.playerControlled?'':' • '+squad.tacticalReason+
                    (squad.defenseRole?' • GÖREV: '+({screen:'Koruma hattı',intercept:'Karşı hücum',
                    'fire-base':'Savunma ateşi'}[squad.defenseRole]||squad.defenseRole):'')+
                    ' • '+squad.personality+' • moral '+squad.morale+'% • düzen '+squad.cohesion+'%'+
                    ' • savunma '+(squad.behaviors?.guard||0)+
                    ' / kaçınma '+(squad.behaviors?.evade||0)+
                    ' / safa dönüş '+(squad.behaviors?.return||0)+
                    ' / dost desteği '+(squad.behaviors?.assist||0));
                armyBattleHudRows.appendChild(line);
            }
        }

        // BUG30: derive live standings from the active army, not dormant arena bots.
        function armyLiveScoreRows(state,playerDeaths){
            const rows=state.squads.map(s=>({
                name:(s.team==='blue'?'🔵 ':'🔴 ')+s.name,
                kills:s.kills,deaths:s.startCount-s.alive,isPlayer:false
            }));
            rows.push({name:'★ Sen (bireysel)',kills:state.playerKills,deaths:playerDeaths,isPlayer:true});
            rows.sort((a,b)=>b.kills-a.kills||a.deaths-b.deaths);
            return rows;
        }
        // OPT15: persistent rows, update only changed text/classes. The row
        // order and all labels remain exactly the original scoreboard values.
        function syncLiveScoreRows(table,rows,doc){
            while(table.children.length>rows.length)table.lastElementChild.remove();
            for(let i=0;i<rows.length;i++){
                const entry=rows[i];
                let row=table.children[i];
                if(!row){
                    row=doc.createElement('div');
                    for(let j=0;j<5;j++){
                        const cell=doc.createElement('span');
                        cell.className='match-live-cell';row.appendChild(cell);
                    }
                    table.appendChild(row);
                }
                const className='match-live-row'+(entry.isPlayer?' is-player':'');
                if(row.className!==className)row.className=className;
                for(let j=0;j<5;j++){
                    const cell=row.children[j],value=String(entry.values[j]);
                    if(cell.textContent!==value)cell.textContent=value;
                }
            }
        }
        function renderLiveScoreboard() {
            if (!tabScoreboardHeld || arenaMatch.phase !== 'playing') return;
            const army=meadowBattleMode&&meadowBattleState;
            document.getElementById('match-live-actor-label').textContent=army?'BİRLİK / OYUNCU':'OYUNCU';
            document.getElementById('match-live-hint').textContent=army?
                'Bölükler ve bireysel oyuncu verisi • Savaş sonucu aktif hedef kurallarına bağlıdır':
                'En çok öldürme kazanır • Eşitlikte az ölüm öne geçer';
            if(army){
                const alive=team=>army.squads.reduce((n,s)=>n+(s.team===team?s.alive:0),0);
                document.getElementById('match-live-mode').textContent=nativeSiegeMode?'KALE KUŞATMASI':'MEYDAN SAVAŞI';
                const summary=document.getElementById('match-live-team-score');
                summary.classList.remove('hidden');
                summary.textContent='MAVİ '+alive('blue')+' — '+alive('red')+' KIRMIZI • Hayatta kalan asker';
                syncLiveScoreRows(liveScoreboardTable,armyLiveScoreRows(army,player.deaths).map((entry,i)=>({
                    isPlayer:entry.isPlayer,values:[i+1,entry.name,entry.kills,entry.deaths,
                        (entry.kills/Math.max(1,entry.deaths)).toFixed(2)]
                })),document);
                liveScoreboardOverlay.classList.remove('hidden');
                liveScoreboardOverlay.setAttribute('aria-hidden','false');
                return;
            }
            const standings = ArenaMatch.leaderboard(player, bots);
            document.getElementById('match-live-mode').textContent =
                arenaMode === 'tdm' ? 'TAKIM SAVAŞI • 4v3' : 'SERBEST ARENA';
            const teamLiveScore = document.getElementById('match-live-team-score');
            teamLiveScore.classList.toggle('hidden',arenaMode !== 'tdm');
            if (arenaMode === 'tdm') {
                const points = ArenaTeams.scores(arenaMode,player,bots);
                teamLiveScore.textContent = 'MAVİ '+points.blue+' — '+points.red+' KIRMIZI';
            }
            syncLiveScoreRows(liveScoreboardTable,standings.map(entry=>{
                const team=entry.isPlayer?ArenaTeams.PLAYER_TEAM:ArenaTeams.teamForBot(Number(entry.id.slice(4)));
                const values=[entry.rank,entry.name,entry.kills,entry.deaths,entry.kd.toFixed(2)].map(value=>
                    arenaMode==='tdm'&&value===entry.name?(team==='blue'?'🔵 ':'🔴 ')+entry.name:String(value));
                return {isPlayer:entry.isPlayer,values};
            }),document);
            liveScoreboardOverlay.classList.remove('hidden');
            liveScoreboardOverlay.setAttribute('aria-hidden', 'false');
        }

        // BUG17/18: reset the physical life independently of round-only weapon clocks.
        function resetPlayerLifeMotion() {
            player.vel.set(0,0,0);
            player.currentHeight=player.standHeight;
            player.onGround=false;
            player.isSliding=false;
            player.bhopChain=0;
            player.walkCycle=0;
            player.tpsMotionState=ArenaCharacterMotion.createState();
            activeWeaponSwing=null;
            lastWeaponSwingRaycasts=0;
            Object.assign(player,{attackAnimTime:0,isDrawingBow:false,bowCharge:0,bowDrawSeconds:0,
                isRMBDown:false,isShielding:false,shieldParryTime:0,lastFieldSwordAt:-Infinity,swayX:0,swayY:0,
                shakeIntensity:0,weaponKick:0,weaponTilt:0,cameraImpactPitch:0,cameraImpactYaw:0});
            impactHoldSeconds=0;
        }

        function resetPlayerCombatHud() {
            for(const id of ['bow-charge-ui'])document.getElementById(id).classList.add('hidden');
            for(const id of ['shield-overlay','ads-overlay','damage-overlay','hitmarker'])
                document.getElementById(id).style.opacity='0';
            document.getElementById('crosshair').style.transform='scale(1)';
            document.getElementById('hud-status-badge').textContent='HAZIR';
            document.getElementById('hud-slide-indicator').textContent='';
            document.getElementById('bow-charge-fill').style.width='0%';
            clearTimeout(damageOverlayTimeout);damageOverlayTimeout=null;
            clearTimeout(hitmarkerTimeout);hitmarkerTimeout=null;
            clearTimeout(impactTextTimeout);impactTextTimeout=null;
            impactTextEl.textContent='';
            impactVignetteEl.className='impact-vignette';
            muzzleLight.intensity=0;
        }

        function respawnPlayerAt(spawn) {
            resetPlayerLifeMotion();
            player.hp=player.maxHp;
            player.pos.set(spawn.x,spawn.y+player.currentHeight,spawn.z);
            resetPlayerCombatHud();
        }

        function resetPlayerRoundState() {
            clearTimeout(pendingMusketReload);pendingMusketReload=null;
            Object.assign(player,{kills:0,deaths:0,streak:0,parries:0,ammo:1,
                lastBowShotAt:-Infinity,lastMusketShotAt:-Infinity,isReloading:false,reloadTimer:0,
                lastReloadStep:1,attackCooldown:0,abilityCooldown:0,quickMeleeTime:0,
                shieldParryCooldown:0,comboStep:0});
            Object.keys(keys).forEach(key=>{keys[key]=false;});
            document.getElementById('reload-indicator').classList.add('hidden');
            document.getElementById('reload-bar-fill').style.width='0%';
            document.getElementById('reload-stage-text').textContent='1/3 BARUT DÖKÜLÜYOR...';
            for(const id of ['medal-container','score-popup-container'])document.getElementById(id).replaceChildren();
        }

        function resetFreeForAllRound() {
            const roundSetupStarted=performance.now();
            clearRoundTransients();
            resetRoundBarrels(castleMapData,meadowMapData,arenaMap);
            frameUiQueue.clear();
            renderSpeedLines(0);
            KTKNativeArmyMatchFinish.restoreHud(document);
            KTKBattlefieldVisualV19.setBattleUi(document,meadowBattleMode);
            hideLiveScoreboard();
            scoreboardRefreshSeconds = 0;
            ArenaTelemetry.reset(arenaTelemetry);
            telemetrySampleAccumulator = 0;
            resetPlayerRoundState();
            const safeSpawn = chooseArenaRespawn(arenaSpawnPool(false), null, false);
            respawnPlayerAt(safeSpawn);
            bots.forEach(bot => {
                const patrolPool=arenaSpawnPool(bot.preferWall);
                bot.targetPoint=patrolPool[(bot.id+2)%patrolPool.length].clone();
                bot.arenaKills = 0;
                bot.arenaDeaths = 0;
                bot.lastRangedShotAt = -Infinity;
                bot.hp = bot.maxHp;
                bot.dead = false;
                bot.respawnTimer = 0;
                bot.hasHelmet = true;
                bot.mesh._parts.helmetGroup.visible = true;
                bot.mesh.rotation.x = 0;
                bot.mesh.rotation.z = 0;
                bot.mesh.scale.set(1, 1, 1);
                bot.mesh.position.copy(chooseArenaRespawn(
                    arenaSpawnPool(bot.preferWall), bot, false));
                bot.navPath.length = 0;
                bot.navGoal = null;
                bot.navRefresh = 0;
                bot.navStuck = 0;
                ArenaBotRecovery.reset(bot.navRecovery);
                bot.navLastPosition.copy(bot.mesh.position);
                bot.tacticGoal = null;
                bot.tacticTargetKey = null;
                bot.tacticLastTarget = null;
                bot.tacticRefresh = 0;
                bot.tacticMode = 'patrol';
                bot.hitReactionTime = 0;
                bot.underFireUntil = 0;
                bot.staggerTime = 0;
                bot.meleeWindup = 0;
                bot.rangedWindup = 0;
                bot.windupTargetKey = null;
                bot.strikePoseTime = 0;
                bot.motionState = ArenaCharacterMotion.createState();
                bot.guardTime = 0;
                bot.guardParryTime = 0;
                bot.guardCooldown = 0;
                ArenaBotDuel.reset(bot.duel);
                bot.attackTimer = 0.8 + Math.random() * 0.8;
                bot.arenaTargetType = null;
                bot.arenaTargetId = null;
                bot.arenaLockTime = 0;
                bot.brainTargetRefresh = 0;
                bot.arenaAggroType = null;
                bot.arenaAggroId = null;
                bot.arenaAggroUntil = 0;
            });
            armyTacticalOpen=false;armyTacticalOverlay.classList.add('hidden');
            // F10 shows the new 624m siege field; Meadow stays at 240.
            armyMapZoom=nativeSiegeMode?312:240;
            if(meadowBattleMode){
                if(!meadowBattleVisual){
                    meadowBattleState=ArenaArmyBattle.create(1600,armyTypeByClass[player.classIdx]);
                    meadowBattleVisual=ArenaArmyRender.create(THREE,scene,meadowBattleState,
                        profile=>createBotMesh(profile.role==='knight'
                            ?{...profile,role:'pikeman',fieldSwordsman:true,fieldKit:true}
                            :{...profile,fieldKit:true}),ArenaCharacterMotion);
                    // OPT14: lossless indexed vertex buffers, shared by Meadow and Siege.
                    optimizeArmyVertexBuffers(THREE,meadowBattleVisual);
                }else meadowBattleState=ArenaArmyBattle.create(1600,armyTypeByClass[player.classIdx]);
                if(nativeSiegeMode){
                    nativeSiegeCastleGeometry(true);
                    nativeSiegeDeployOriginalG54(meadowBattleState);
                }
                ArenaArmyBattle.setWorldObstacles(meadowBattleState,
                    nativeSiegeMode?nativeSiegeNativeBoxes():meadowSpec.boxes);
                // The original G5.4 route authority must see ALL live AK26
                // stone before a defender captain plans a single move.
                nativeSiegeDoctrineV27=nativeSiegeMode?
                  KTKSiegeDefenderDoctrineV27.create(meadowBattleState,ArenaArmyBattle):null;
                nativeSiegeRouteWatchV28=nativeSiegeMode?
                  KTKSiegeRouteWatchV28.create(
                    meadowBattleState,ArenaArmyBattle,nativeSiegeDoctrineV27):null;
                meadowBattleVisual.group.visible=true;
                meadowBattleVisual.update(meadowBattleState);
                syncArmyArrowDrawCount();
                for(const bot of bots){
                    bot.dead=true;
                    bot.respawnTimer=Infinity;
                    bot.mesh.visible=false;
                    bot.label.style.display='none';
                }
                const own=meadowBattleState.squads[meadowBattleState.playerSquadId];
                player.pos.set(nativeSiegeMode?0:own.x-12,player.currentHeight,
                    nativeSiegeMode?-69:own.z);
                ArenaArmyBattle.setPlayerPosition(meadowBattleState,player.pos.x,player.pos.z,
                    player.pos.y-player.currentHeight,player.currentHeight);
                if(nativeSiegeMode){
                    nativeSiegeDeploymentEvidence=KTKSiegeExpansionV25.deployment(
                      meadowBattleState,player.pos);
                    if(nativeSiegeDeploymentEvidence.redInside!==70||
                       nativeSiegeDeploymentEvidence.blueOutside!==70||
                       !nativeSiegeDeploymentEvidence.playerOutside)
                      throw Error('AK25: real G5.4 70v70 must start on opposite castle sides');
                    // AK26: reject actual soldiers starting inside a wall.
                    // Read authentic post-deployment G5.4 positions only.
                    nativeSiegeDefenseSpawnIntrusions=meadowBattleState.soldiers.filter(u=>
                      nativeSiegeDefenseV26.wallBoxes.some(b=>
                        u.x>b.minX-.65&&u.x<b.maxX+.65&&
                        u.z>b.minZ-.65&&u.z<b.maxZ+.65)).length;
                    if(nativeSiegeDefenseSpawnIntrusions)
                      throw Error('AK26: genuine G5.4 soldiers spawned in defensive stone');
                }
                if(nativeSiegeMode)nativeSiegeResetEquipment();
                meadowArmySelectedOrder='hold';
                // Class remains the player's weapon class, but now also dictates troop ownership.
                player.yaw=nativeSiegeMode?Math.PI:-Math.PI/2; // Castle attackers look toward north (+z).

            } else {
                meadowBattleState=null;
                if(meadowBattleVisual)meadowBattleVisual.group.visible=false;
                for(const bot of bots){bot.mesh.visible=true;bot.dead=false;}
            }
            armyBattleHud.classList.toggle('hidden',!meadowBattleMode);
            nativeSiegePanel.classList.toggle('hidden',!nativeSiegeMode);
            KTKNativeSiegeHud.setMode(nativeSiegeMode);
            syncKissMeadowMode();
            meadowBattleHudTimer=0;
            document.getElementById('kill-feed').replaceChildren();
            document.getElementById('reload-indicator').classList.add('hidden');
            document.getElementById('bow-charge-ui').classList.add('hidden');
            document.getElementById('shield-overlay').style.opacity = '0';
            prepareArenaShadersForRound();
            ArenaMatch.begin(arenaMatch);
            lastTime=performance.now();fpsFrames=0;fpsTimer=0;
            KTKRoundPerformance.begin(performanceSamples,{map:nativeSiegeMode?'siege':meadowBattleMode?'meadow':arenaMap==='castle'?'arena':arenaMap,engineMap:arenaMap,mode:arenaMode,durationSeconds:arenaMatch.durationSeconds,setupMs:lastTime-roundSetupStarted,quality:gameSettings.quality,pixelRatio:renderer.getPixelRatio()});
            performanceSamples.firstFrameStarted=lastTime;
            matchTimeSeconds = arenaMatch.remaining;
            setHudText(document.getElementById('hud-timer'),ArenaMatch.clock(matchTimeSeconds));
            matchResultsOverlay.classList.add('hidden');
            lastTeamHud = '';
            renderTeamHUD();
            updateTeamAppearance();
            updateHUD();
        }

        function showMatchResults() {
            hideLiveScoreboard();
            const result = ArenaMatch.finish(arenaMatch, player, bots);
            if(meadowBattleMode&&meadowBattleState){
                const summary=ArenaArmyBattle.snapshot(meadowBattleState);
                KTKNativeArmyMatchFinish.decorate(arenaMatch,result,summary,nativeSiegeMode,
                  !!(nativeSiegeMode&&nativeSiegeEquipment?.win));
                if(nativeSiegeMode&&nativeSiegeEquipment)result.siegeDepth=siegeDepthSnapshot(meadowBattleState.soldiers,nativeSiegeEquipment,nativeSiegeGateOpen);
                setHudText(document.getElementById('yt08-result-reason'),ArenaMatch.describeOutcome(nativeSiegeMode?'siege':'meadow',arenaMode,result));
                const personal=summary.squads[summary.playerSquadId];
                setHudText(document.getElementById('yt08-result-contribution'),'Sen: '+summary.playerKills+' etkisiz · Kendi bölüğün: '+personal.alive+'/'+personal.total+' asker, '+personal.kills+' etkisiz');
                matchDurationLabel.textContent=ArenaMatch.clock(result.seconds);
                document.getElementById('match-results-mode-label').textContent=
                    (nativeSiegeMode?'KALE KUŞATMASI • 140 ASKER':
                     'MEYDAN SAVAŞI • 140 ASKER • '+(result.battleReason==='elimination'?'ORDUNUN TÜKENMESİ':'SÜRE SONU · KALAN ASKER SAYISI'));
                teamResults.classList.remove('hidden');
                teamResults.textContent='MAVİ '+summary.blue+' asker — '+summary.red+' asker KIRMIZI';
                matchWinnerTitle.textContent=nativeSiegeMode?
                    (nativeSiegeEquipment?.win?'🏆 MAVİ ORDU KALEYİ ELE GEÇİRDİ!':
                     summary.winner==='blue'?'🏆 MAVİ ORDU KALE SAVUNUCULARINI YENDİ!':
                     summary.winner==='red'?'🏰 KIRMIZI KALE SAVUNMASI KAZANDI!':
                     '🏰 KUŞATMA SÜRESİ DOLDU • KALE ELE GEÇİRİLEMEDİ'):
                    summary.winner==='blue'?'🏆 MAVİ ORDU KAZANDI!'
                    :summary.winner==='red'?'🏆 KIRMIZI ORDU KAZANDI!'
                    :summary.blue===summary.red?'⚔️ MEYDAN MUHAREBESİ BERABERE!'
                    :summary.blue>summary.red?'🏆 MAVİ ORDU ÜSTÜN!':'🏆 KIRMIZI ORDU ÜSTÜN!';
                matchResultsTable.replaceChildren();
                for(const unit of summary.squads){
                    const row=document.createElement('div');
                    row.className='p-2 rounded bg-slate-800/80 font-bold';
                    row.style.color=unit.team==='blue'?'#93c5fd':'#fda4af';
                    row.textContent=unit.name+' • '+unit.alive+'/'+unit.total+
                        ' asker • '+unit.kills+' etkisiz hâle getirilen düşman';
                    matchResultsTable.appendChild(row);
                }
                isGameActive=false;
                armyBattleHud.classList.add('hidden');
                matchResultsOverlay.classList.remove('hidden');
                KTKNativeArmyMatchFinish.showResults(document);
                if(document.pointerLockElement===canvas&&document.exitPointerLock)
                    document.exitPointerLock();
                return;
            }
            KTKNativeArmyMatchFinish.restoreHud(document);
            const teamResult = ArenaTeams.result(arenaMode,player,bots);
            if (teamResult) Object.assign(result,teamResult);
            setHudText(document.getElementById('yt08-result-reason'),ArenaMatch.describeOutcome('arena',arenaMode,result));
            const ownResult=result.standings.find(row=>row.isPlayer);
            setHudText(document.getElementById('yt08-result-contribution'),'Sen: '+ownResult.kills+' öldürme · '+ownResult.deaths+' ölüm · Sıra '+ownResult.rank);
            matchDurationLabel.textContent = ArenaMatch.clock(result.seconds);
            document.getElementById('match-results-mode-label').textContent =
                (arenaMode === 'tdm' ? 'TAKIM SAVAŞI • 4v3 • TAKIM ÖLDÜRME TOPLAMI' : 'SERBEST ARENA • ÖLDÜRME, EŞİTLİKTE AZ ÖLÜM')+
                (arenaMap==='meadow' ? ' • ÇİMENLİK MEYDAN' : ' • KALE');
            teamResults.classList.toggle('hidden',arenaMode !== 'tdm');
            if (teamResult) {
                teamResults.textContent = 'MAVİ '+teamResult.scores.blue+
                    ' — '+teamResult.scores.red+' KIRMIZI';
            }
            isGameActive = false;
            activeWeaponSwing = null;
            Object.keys(keys).forEach(key => { keys[key] = false; });
            matchResultsTable.replaceChildren();
            matchWinnerTitle.textContent = arenaMode === 'tdm'
                ? (teamResult.winner === 'draw' ? '🤝 TAKIMLAR BERABERE!'
                    : teamResult.playerWon ? '🏆 MAVİ TAKIM KAZANDI!'
                    : '🏆 KIRMIZI TAKIM KAZANDI!')
                : result.playerWon ? '🏆 ARENAYI KAZANDIN!'
                : '🏆 KAZANAN: ' + result.winnerName;
            result.standings.forEach(entry => {
                const line = document.createElement('div');
                line.className = 'grid grid-cols-[2.5rem_1fr_3rem_3rem_3.5rem] items-center gap-2 rounded-lg px-3 py-2 border border-white/10 ' +
                    (entry.isPlayer ? 'bg-amber-500/20 text-amber-200' : 'bg-slate-800/80 text-slate-100');
                for (const value of [entry.rank, entry.name, entry.kills, entry.deaths, entry.kd.toFixed(2)]) {
                    const cell = document.createElement('span');
                    cell.className = 'text-sm sm:text-base font-bold krunker-text truncate';
                    const team = entry.isPlayer ? ArenaTeams.PLAYER_TEAM
                        : ArenaTeams.teamForBot(Number(entry.id.slice(4)));
                    cell.textContent = arenaMode === 'tdm' && value === entry.name
                        ? (team === 'blue' ? '🔵 ' : '🔴 ') + entry.name
                        : String(value);
                    line.appendChild(cell);
                }
                matchResultsTable.appendChild(line);
            });
            matchResultsOverlay.classList.remove('hidden');
            if (document.pointerLockElement === canvas && document.exitPointerLock)
                document.exitPointerLock();
        }

        // Apply saved engine settings without startup controls.
        mouseSensitivity=gameSettings.sensitivity;
        sfx.setVolume(gameSettings.volume);
        const targetRatio=ktkQualityPixelRatio(gameSettings.quality,window.devicePixelRatio);
        if(Math.abs(renderer.getPixelRatio()-targetRatio)>.001){
            renderer.setPixelRatio(targetRatio);
            invalidateIdleScene();
        }
