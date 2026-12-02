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

