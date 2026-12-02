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

