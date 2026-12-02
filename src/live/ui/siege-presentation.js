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
