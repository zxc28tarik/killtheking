        // The player starts at a real main menu. Class/map selectors stay deleted.
        const ktkMainMenu=document.getElementById('ktk-main-menu');
        const ktkMenuPlay=document.getElementById('ktk-menu-play');
        const ktkMenuHome=document.getElementById('ktk-menu-home');
        const ktkMenuSettingsPanel=document.getElementById('ktk-menu-settings-panel');
        const ktkMenuHelpPanel=document.getElementById('ktk-menu-help-panel');
        const ktkMenuClassPanel=document.getElementById('ktk-menu-class-panel');
        const ktkClassButtons=[...ktkMenuClassPanel.querySelectorAll('[data-ktk-class]')];
        const ktkClassDetail=document.getElementById('ktk-class-detail');
        const ktkMenuQuality=document.getElementById('ktk-menu-quality');
        const ktkMenuVolume=document.getElementById('ktk-menu-volume');
        const ktkMenuSensitivity=document.getElementById('ktk-menu-sensitivity');
        function ktkMenuPage(page='home'){
            ktkMenuHome.hidden=page!=='home';
            ktkMenuClassPanel.hidden=page!=='classes';
            ktkMenuSettingsPanel.hidden=page!=='settings';
            ktkMenuHelpPanel.hidden=page!=='help';
            ktkMainMenu.classList.toggle('ktk-choosing',page==='classes');
        }
        function ktkSelectMenuClass(index){
            window.selectClass(index);
            const chosen=player.classIdx;
            for(const button of ktkClassButtons){
                const selected=Number(button.dataset.ktkClass)===chosen;
                button.classList.toggle('is-selected',selected);
                button.setAttribute('aria-pressed',String(selected));
            }
            const cls=CLASSES[chosen];
            ktkClassDetail.textContent=cls.weaponName+' · '+cls.maxHp+' CAN';
        }
        function ktkMenuSync(){
            const shown=arenaMatch.phase==='menu'||arenaMatch.phase==='paused';
            ktkMainMenu.hidden=!shown;
            ktkMainMenu.setAttribute('aria-hidden',String(!shown));
            ktkMenuPlay.textContent=arenaMatch.phase==='paused'?'DEVAM ET':'OYNA';
            if(shown)ktkMenuPage('home');
        }
        function ktkMenuStart(){
            if(armyTacticalOpen||arenaMatch.phase==='results')return;
            sfx.init();
            if(arenaMatch.phase==='menu')resetFreeForAllRound();
            ktkMainMenu.hidden=true;
            ktkMainMenu.setAttribute('aria-hidden','true');
            if(canvas.requestPointerLock){
                try{
                    const pending=canvas.requestPointerLock();
                    if(pending&&typeof pending.catch==='function')pending.catch(()=>ktkMenuLockFailed());
                }catch(_){ktkMenuLockFailed();}
            }else ktkMenuLockFailed();
        }
        function ktkMenuLockFailed(){
            if(document.pointerLockElement===canvas)return;
            if(arenaMatch.phase==='playing')ArenaMatch.pause(arenaMatch);
            isGameActive=false;
            ktkMenuSync();
        }
        ktkMenuQuality.value=gameSettings.quality;
        ktkMenuVolume.value=String(gameSettings.volume);
        ktkMenuSensitivity.value=String(gameSettings.sensitivity);
        function ktkMenuSaveSettings(){
            gameSettings=ArenaSettings.normalize({...gameSettings,
                quality:ktkMenuQuality.value,
                volume:Number(ktkMenuVolume.value),
                sensitivity:Number(ktkMenuSensitivity.value)});
            ArenaSettings.save(arenaSettingsStore,gameSettings);
            sfx.setVolume(gameSettings.volume);
            mouseSensitivity=gameSettings.sensitivity;
            const ratio=ktkQualityPixelRatio(gameSettings.quality,window.devicePixelRatio);
            if(Math.abs(renderer.getPixelRatio()-ratio)>.001){
                renderer.setPixelRatio(ratio);
                renderer.setSize(window.innerWidth,window.innerHeight);
                invalidateIdleScene();
            }
        }
        ktkMenuQuality.addEventListener('change',ktkMenuSaveSettings);
        ktkMenuVolume.addEventListener('input',ktkMenuSaveSettings);
        ktkMenuSensitivity.addEventListener('input',ktkMenuSaveSettings);
        // New game: main menu -> class choice -> confirmed launch. Resume skips class choice.
        ktkMenuPlay.addEventListener('click',()=>{
            if(arenaMatch.phase==='menu'){
                ktkSelectMenuClass(player.classIdx);
                ktkMenuPage('classes');
            }else ktkMenuStart();
        });
        ktkClassButtons.forEach(button=>button.addEventListener('click',()=>ktkSelectMenuClass(Number(button.dataset.ktkClass))));
        document.getElementById('ktk-class-back').addEventListener('click',()=>ktkMenuPage('home'));
        document.getElementById('ktk-class-confirm').addEventListener('click',ktkMenuStart);
        document.getElementById('ktk-menu-settings').addEventListener('click',()=>ktkMenuPage('settings'));
        document.getElementById('ktk-menu-help').addEventListener('click',()=>ktkMenuPage('help'));
        ktkMainMenu.querySelectorAll('.ktk-menu-back').forEach(button=>button.addEventListener('click',()=>ktkMenuPage('home')));
        // Initial menu is visible in static HTML; no match state read before engine initialization.
        canvas.addEventListener('click',()=>{
            if(!ktkMainMenu.hidden||document.pointerLockElement===canvas)return;
            ktkMenuStart();
        });
        
        
        
        document.getElementById('match-replay-btn').addEventListener('click', () => {
            resetFreeForAllRound();
            isGameActive = true;
            if (canvas.requestPointerLock) canvas.requestPointerLock();
        });
        // Optional local diagnostic export after a round; no network or gameplay mutation.
        document.getElementById('match-qa-export-btn').addEventListener('click', () => {
            if (arenaMatch.phase !== 'results' || !arenaMatch.result) return;
            const report = {
                schema: 'killtheking-match-qa-v2',
                mode: arenaMode,
                renderPerformance: window.krunkerPerformanceReport(),
                matchResult: arenaMatch.result,
                metrics: window.krunkerArenaBalanceReport()
            };
            const blob = new Blob([JSON.stringify(report, null, 2)],
                {type:'application/json'});
            const url = URL.createObjectURL(blob);
            const link = document.createElement('a');
            link.href = url;
            link.download = 'KillTheKing_' + arenaMode.toUpperCase() + '_QA_' +
                Math.round(arenaMatch.durationSeconds / 60) + 'min.json';
            document.body.appendChild(link);
            link.click();
            link.remove();
            setTimeout(() => URL.revokeObjectURL(url), 1000);
        });
        // BUG24: input state is owned by the active, focused game view.
        function clearPlayerCombatInput(){
            clearKissClassNotice();
            for(const code in keys)keys[code]=false;
            player.isDrawingBow=false;
            player.bowCharge=0;
            player.bowDrawSeconds=0;
            player.isRMBDown=false;
            player.isShielding=false;
            player.shieldParryTime=0;
            document.getElementById('bow-charge-ui').classList.add('hidden');
            document.getElementById('shield-overlay').style.opacity='0';
            document.getElementById('ads-overlay').style.opacity='0';
            document.getElementById('crosshair').style.transform='scale(1)';
            document.getElementById('hud-status-badge').textContent='HAZIR';
            hideLiveScoreboard();
        }
        document.addEventListener('pointerlockchange', () => {
            if (document.pointerLockElement === canvas) {
                if(armyTacticalOpen&&kissArmyReturning)finishArmyTacticalReturn();
                if (arenaMatch.phase === 'paused') {ArenaMatch.resume(arenaMatch);lastTime=performance.now();}
                isGameActive = arenaMatch.phase === 'playing';
                ktkMainMenu.hidden=true;
                ktkMainMenu.setAttribute('aria-hidden','true');
            } else {
                clearPlayerCombatInput();
                if(armyTacticalOpen&&meadowBattleMode&&arenaMatch.phase==='playing'){
                    isGameActive=true;
                    return;
                }
                if (arenaMatch.phase === 'playing') ArenaMatch.pause(arenaMatch);
                isGameActive = false;
                activeWeaponSwing = null;
                if(arenaMatch.phase==='paused')ktkMenuSync();
            }
        });

        document.addEventListener('mousemove', (e) => {
            if (!isGameActive||armyTacticalOpen||document.pointerLockElement!==canvas) return;
            const isZoomed = (player.classIdx === 3 || player.classIdx === 2) && player.isRMBDown;
            const sens = 0.0022 * mouseSensitivity * (isZoomed ? 0.55 : 1.0);
            player.yaw -= e.movementX * sens;
            player.pitch -= e.movementY * sens;
            player.pitch = Math.max(-Math.PI / 2.1, Math.min(Math.PI / 2.1, player.pitch));

            // Add weapon sway impulse
            player.swayX = THREE.MathUtils.clamp(player.swayX - e.movementX * 0.0006, -0.08, 0.08);
            player.swayY = THREE.MathUtils.clamp(player.swayY + e.movementY * 0.0006, -0.08, 0.08);
        });

        window.addEventListener('mousedown', (e) => {
            if (!isGameActive || armyTacticalOpen || document.pointerLockElement !== canvas) return;
            if (e.button === 0) {
                if (player.classIdx === 2) {
                    // The old four-second cooldown is now incorporated into
                    // recovery + drawing; no drawing for the first 1s after a shot.
                    if (!player.isDrawingBow && player.attackCooldown <= 0 &&
                        ArenaWeaponBalance.bowCanDraw(player.lastBowShotAt,arenaClock)) {
                        player.isDrawingBow = true;
                        player.bowCharge = 0;
                        player.bowDrawSeconds = 0;
                        document.getElementById('bow-charge-ui').classList.remove('hidden');
                    }
                } else {
                    performPrimaryAttack();
                }
            } else if (e.button === 2) {
                player.isRMBDown = true;
                if (player.classIdx === 0) {
                    // Fresh shield raise grants a short parry, never spammable.
                    if (!player.isShielding && player.shieldParryCooldown <= 0) {
                        player.shieldParryTime = ArenaCombatDefense.PARRY_DURATION;
                        player.shieldParryCooldown = ArenaCombatDefense.PARRY_COOLDOWN;
                    }
                    player.isShielding = true;
                    document.getElementById('shield-overlay').style.opacity = '1';
                    document.getElementById('hud-status-badge').textContent = player.shieldParryTime > 0 ? '⚔️ SAVUŞTURMA PENCERESİ' : '🛡️ KALKAN AÇIK';
                } else if (player.classIdx === 1) {
                    // Pikeman triggers Kargı Hücumu!
                    performQuickAbilityOrMelee();
                } else {
                    // Archer / Musketeer ADS Zoom
                    document.getElementById('ads-overlay').style.opacity = '1';
                    document.getElementById('crosshair').style.transform = 'scale(0.65)';
                }
            }
        });

        window.addEventListener('mouseup', (e) => {
            if (e.button === 0 && player.classIdx === 2 && player.isDrawingBow) {
                releaseChargedBow();
            } else if (e.button === 2) {
                player.isRMBDown = false;
                player.isShielding = false;
                player.shieldParryTime = 0;
                document.getElementById('shield-overlay').style.opacity = '0';
                document.getElementById('ads-overlay').style.opacity = '0';
                document.getElementById('crosshair').style.transform = 'scale(1)';
                document.getElementById('hud-status-badge').textContent = 'HAZIR';
            }
        });

        window.addEventListener('contextmenu', e => e.preventDefault());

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
        function suspendUnfocusedGame(){
            clearPlayerCombatInput();
            kissArmyBlockedKeys.clear();kissArmyReturning=false;kissArmyReturnMessage.hidden=true;
            if (arenaMatch.phase !== 'playing') return;
            armyTacticalOpen=false;
            armyTacticalOverlay.classList.add('hidden');
            ArenaMatch.pause(arenaMatch);
            isGameActive=false;
            activeWeaponSwing=null;
            if(document.pointerLockElement===canvas&&document.exitPointerLock)
                document.exitPointerLock();
        }
        window.addEventListener('blur',suspendUnfocusedGame);
        document.addEventListener('visibilitychange',()=>{
            if(document.hidden)suspendUnfocusedGame();
        });

        const speedLinesCanvas = document.getElementById('speed-lines-canvas');
        const speedLinesCtx = speedLinesCanvas.getContext('2d');

        function resizeCanvases() {
            invalidateIdleScene();
            camera.aspect = window.innerWidth / window.innerHeight;
            camera.updateProjectionMatrix();
            const targetRatio=ktkQualityPixelRatio(gameSettings.quality,window.devicePixelRatio);
            if(Math.abs(renderer.getPixelRatio()-targetRatio)>.001)renderer.setPixelRatio(targetRatio);
            renderer.setSize(window.innerWidth, window.innerHeight);
            speedLinesCanvas.width = window.innerWidth;
            speedLinesCanvas.height = window.innerHeight;
        }
        window.addEventListener('resize', resizeCanvases);
        resizeCanvases();

