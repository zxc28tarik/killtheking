        // The player starts at a real main menu. Class/map selectors stay deleted.
        const ktkMainMenu=document.getElementById('ktk-main-menu');
        const ktkMenuPlay=document.getElementById('ktk-menu-play');
        const ktkMenuHome=document.getElementById('ktk-menu-home');
        const ktkMenuSettingsPanel=document.getElementById('ktk-menu-settings-panel');
        const ktkMenuHelpPanel=document.getElementById('ktk-menu-help-panel');
        const ktkMenuQuality=document.getElementById('ktk-menu-quality');
        const ktkMenuVolume=document.getElementById('ktk-menu-volume');
        const ktkMenuSensitivity=document.getElementById('ktk-menu-sensitivity');
        function ktkMenuPage(page='home'){
            ktkMenuHome.hidden=page!=='home';
            ktkMenuSettingsPanel.hidden=page!=='settings';
            ktkMenuHelpPanel.hidden=page!=='help';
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
            ktkRequestGameLock();
        }
        // Both first play and replay wait for actual pointer-lock acquisition.
        function ktkRequestGameLock(){
            if(document.pointerLockElement===canvas){
                if(arenaMatch.phase==='paused'){ArenaMatch.resume(arenaMatch);lastTime=performance.now();}
                isGameActive=arenaMatch.phase==='playing';
                ktkMainMenu.hidden=true;
                ktkMainMenu.setAttribute('aria-hidden','true');
                return;
            }
            isGameActive=false;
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
            if(document.pointerLockElement===canvas||armyTacticalOpen||
                (arenaMatch.phase!=='playing'&&arenaMatch.phase!=='paused'))return;
            if(arenaMatch.phase==='playing')ArenaMatch.pause(arenaMatch);
            isGameActive=false;
            ktkMenuSync();
        }
        // Some browsers signal a rejected lock via an event, not a Promise.
        document.addEventListener('pointerlockerror',()=>{
            if(ktkMainMenu.hidden&&!armyTacticalOpen)ktkMenuLockFailed();
        });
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
        // Play starts directly with the current class; no startup selector.
        ktkMenuPlay.addEventListener('click',ktkMenuStart);
        document.getElementById('ktk-menu-settings').addEventListener('click',()=>ktkMenuPage('settings'));
        document.getElementById('ktk-menu-help').addEventListener('click',()=>ktkMenuPage('help'));
        ktkMainMenu.querySelectorAll('.ktk-menu-back').forEach(button=>button.addEventListener('click',()=>ktkMenuPage('home')));
        // Initial menu is visible in static HTML; no match state read before engine initialization.
        canvas.addEventListener('click',()=>{
            if(!ktkMainMenu.hidden||document.pointerLockElement===canvas)return;
            ktkMenuStart();
        });
        
        
        
