        let kissClassNoticeTimeout=0;
        function clearKissClassNotice(){
            clearTimeout(kissClassNoticeTimeout);
            document.getElementById('kiss-class-notice').hidden=true;
        }
        function showKissClassNotice(){
            const notice=document.getElementById('kiss-class-notice');
            clearTimeout(kissClassNoticeTimeout);
            notice.textContent=(player.classIdx+1)+' · '+['Şövalye','Mızrakçı','Okçu','Tüfekçi'][player.classIdx];
            notice.hidden=false;
            kissClassNoticeTimeout=setTimeout(clearKissClassNotice,1800);
        }
        window.addEventListener('keydown', (e) => {
            if(armyTacticalOpen){
                if(!['Tab','Enter','Escape','KeyT','F10'].includes(e.code))kissArmyBlockedKeys.add(e.code);
                if(e.code==='Escape'){e.preventDefault();closeArmyTacticalMap();}
                else if(e.code==='KeyT'&&!e.repeat){e.preventDefault();if(kissArmyView!=='map')setKissArmyView('map');else closeArmyTacticalMap();}
                else if(e.code==='F10'&&!e.repeat){e.preventDefault();if(kissArmyView!=='commands')setKissArmyView('commands');else closeArmyTacticalMap();}
                return;
            }
            if(kissArmyBlockedKeys.has(e.code)){if(e.repeat){e.preventDefault();return;}kissArmyBlockedKeys.delete(e.code);}
            if(meadowBattleMode&&isGameActive&&document.pointerLockElement===canvas&&arenaMatch.phase==='playing'&&!e.repeat){
                if(e.code==='F10'){e.preventDefault();if(nativeSiegeMode)KTKNativeSiegeHud.flip();else openMeadowCommandMenu();return;}
                if(nativeSiegeMode){
                    const siegeHotkeys={F6:'native-siege-tower-order',
                      F7:'native-siege-ram-order',F8:'native-siege-cat-order',
                      F9:'native-siege-assault-order'};
                    const buttonId=siegeHotkeys[e.code];
                    if(buttonId){
                        e.preventDefault();
                        const btn=document.getElementById(buttonId);
                        if(btn&&!btn.disabled)btn.click();
                        return;
                    }
                }
                if(e.code==='KeyT'){e.preventDefault();openArmyTacticalMap();return;}
                if(e.code==='BracketLeft'){e.preventDefault();setArmySpacing(Math.max(.65,currentSquad().spacingScale-.1));return;}
                if(e.code==='BracketRight'){e.preventDefault();setArmySpacing(Math.min(1.65,currentSquad().spacingScale+.1));return;}
                const orderHotkeys={KeyG:'follow',KeyJ:'hold',KeyK:'advance',KeyL:'charge',
                    KeyU:'retreat',KeyY:'flank',KeyN:'skirmish'};
                const formationHotkeys={KeyZ:'line',KeyX:'column',KeyO:'square',
                    KeyB:'wedge',KeyM:'loose',KeyI:'shield'};
                const fireHotkeys={Digit7:'free',Digit8:'volley',Digit9:'hold'};
                if(orderHotkeys[e.code]){e.preventDefault();issuePlayerOrder(orderHotkeys[e.code]);return;}
                if(formationHotkeys[e.code]){e.preventDefault();changeArmyFormation(formationHotkeys[e.code]);return;}
                if(fireHotkeys[e.code]){e.preventDefault();changeArmyFire(fireHotkeys[e.code]);return;}
            }
            if (e.code === 'Tab') {
                // Keep native TAB keyboard navigation usable outside active gameplay.
                if (isGameActive && arenaMatch.phase === 'playing') {
                    e.preventDefault();
                    tabScoreboardHeld = true;
                    if (!e.repeat) {
                        renderLiveScoreboard();
                        scoreboardRefreshSeconds = 0.15;
                    }
                }
                return;
            }
            if (!isGameActive || document.pointerLockElement !== canvas || !document.hasFocus()) return;
            keys[e.code] = true;
            if (!e.repeat&&/^Digit[1-4]$/.test(e.code)) {
                const previous=player.classIdx;
                selectClass(Number(e.code.slice(-1))-1);
                if(!meadowBattleMode&&player.classIdx!==previous)showKissClassNotice();
            }
            if (e.code === 'KeyR') startReload();
            if(e.code==='KeyV'&&meadowBattleMode&&!e.repeat){
                e.preventDefault();performFieldSwordStrike();
            }else if ((e.code === 'KeyF' || e.code === 'KeyV')&&!e.repeat) performQuickAbilityOrMelee();
            if (e.code === 'KeyH') setAtmosphere(currentAtmosphereIdx + 1);
            if (e.code === 'KeyP' && !e.repeat) toggleThirdPerson();
        });

        window.addEventListener('keyup', (e) => {
            kissArmyBlockedKeys.delete(e.code);
            if (e.code === 'Tab') {
                if (tabScoreboardHeld) e.preventDefault();
                hideLiveScoreboard();
                return;
            }
            keys[e.code] = false;
        });
