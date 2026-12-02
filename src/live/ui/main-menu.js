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
        
        
        
