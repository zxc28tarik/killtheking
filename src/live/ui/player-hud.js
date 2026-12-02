        // FIT03a: write HUD text/class only when the visible value changes.
        function setHudText(el,value) {
            const text=String(value);
            if(el.textContent!==text)el.textContent=text;
        }
        function setHudClass(el,value) {
            if(el.className!==value)el.className=value;
        }
        let lastHudWeaponIcon=null;
        function updateHUD() {
            const cls = CLASSES[player.classIdx];
            setHudText(document.getElementById('hud-hp-text'),`${Math.ceil(player.hp)} / ${player.maxHp}`);
            const hpPct = Math.max(0, Math.min(100, (player.hp / player.maxHp) * 100));
            const hpBar = document.getElementById('hud-hp-bar');
            const hpWidth=`${hpPct}%`;
            if(hpBar.style.width!==hpWidth)hpBar.style.width=hpWidth;
            setHudClass(hpBar,`h-full transition-all duration-150 ${hpPct > 55 ? 'bg-lime-400' : hpPct > 25 ? 'bg-amber-400' : 'bg-rose-500'}`);

            setHudText(document.getElementById('hud-class-name'),cls.name);
            const shortTips=meadowBattleMode?
                ['','F: Mızrak hücumu · V: Kılıç','Yay · F/V: Kılıç','Tüfek · R: Doldur · F/V: Kılıç']:
                ['Sağ tık: Kalkan','Sağ tık: Hücum · Hız hasarı','Sol tık basılı: Yayı ger','Sağ tık: Nişan · R: Doldur'];
            setHudText(document.getElementById('hud-class-tip'),shortTips[player.classIdx]);
            if(lastHudWeaponIcon!==cls.svgIcon){
                document.getElementById('hud-weapon-icon').innerHTML=cls.svgIcon;
                lastHudWeaponIcon=cls.svgIcon;
            }

            if (cls.id === 3) {
                setHudText(document.getElementById('hud-ammo'),player.isReloading
                    ? 'Dolduruluyor…'
                    : `${meadowBattleMode?'':'Mermi '}${player.ammo} / 1${meadowBattleMode?' · Kılıç [V]':''}`);
            } else {
                setHudText(document.getElementById('hud-ammo'),['Kılıç','Kargı','Yay'][player.classIdx]+(meadowBattleMode?' + Kılıç [V]':''));
            }

            // Ability status badge
            const abilBadge = document.getElementById('hud-ability-badge');
            if (player.abilityCooldown > 0) {
                setHudText(abilBadge,`Yetenek · ${player.abilityCooldown.toFixed(1)} sn`);
                setHudClass(abilBadge,'text-[11px] font-extrabold bg-slate-800 text-gray-400 border border-white/10 px-2 py-0.5 rounded krunker-text');
            } else {
                const labels = [
                    'F · Kalkan çarpması',
                    'F · Kargı hücumu',
                    'F · Hançer',
                    'F · Süngü / hançer'
                ];
                setHudText(abilBadge,labels[player.classIdx]);
                setHudClass(abilBadge,'text-[11px] font-extrabold bg-amber-500/20 text-amber-300 border border-amber-400/40 px-2 py-0.5 rounded krunker-text');
            }

            setHudText(document.getElementById('hud-kills'),player.kills);
            setHudText(document.getElementById('hud-deaths'),player.deaths);
            setHudText(document.getElementById('hud-streak'),player.streak);
            const streakNode=document.getElementById('kiss-arena-streak');
            const zeroStreak=String(player.streak===0);
            if(streakNode.dataset.kissZeroStreak!==zeroStreak)streakNode.dataset.kissZeroStreak=zeroStreak;
        }

        selectClass(3);

