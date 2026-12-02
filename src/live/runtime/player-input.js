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

