        // ============================================================================
        // 9. COMBAT, MEDALS, HITMARKERS & KILL FEED
        // ============================================================================
        const raycaster = new THREE.Raycaster();
        let hitmarkerTimeout = null;
        let impactHoldSeconds = 0;
        const impactVignetteEl = document.getElementById('impact-vignette');
        const impactTextEl = document.getElementById('impact-text');
        let impactTextTimeout = null;

        // Keep high-speed movement responsive; only slow simulation for a few real milliseconds.
        // Values deliberately below cinematic-style 100+ ms pauses.
        function registerWeaponSwing(type) {
            const kick = type === 'musket' ? 0.36 : type === 'spear' ? 0.19 : type === 'bow' ? 0.13 : 0.22;
            player.weaponKick = Math.max(player.weaponKick, kick);
            player.weaponTilt += type === 'musket' ? 0.09 : type === 'spear' ? -0.065 : 0.055;
            player.cameraImpactPitch += type === 'musket' ? 0.055 : type === 'bow' ? 0.009 : 0.016;
            player.shakeIntensity = Math.max(player.shakeIntensity, type === 'musket' ? 0.26 : 0.085);
        }
        function showImpactScreen(isHeadshot, lethal, heavy) {
            if (!impactVignetteEl || !impactTextEl) return;
            impactVignetteEl.className = 'impact-vignette ' + (lethal ? 'impact-kill' : isHeadshot ? 'impact-head' : 'impact-body');
            impactVignetteEl.style.animation = 'none';
            void impactVignetteEl.offsetWidth;
            impactVignetteEl.style.animation = '';
            if (isHeadshot || lethal) {
                impactTextEl.textContent = lethal ? '✦ DÜŞMAN DÜŞTÜ' : '✦ KRİTİK İSABET';
                impactTextEl.className = 'impact-text' + (lethal ? ' impact-text-kill' : '');
                impactTextEl.style.animation = 'none';
                void impactTextEl.offsetWidth;
                impactTextEl.style.animation = '';
                clearTimeout(impactTextTimeout);
                impactTextTimeout = setTimeout(() => { impactTextEl.textContent = ''; }, 440);
            }
        }
        function registerConfirmedHit(weaponName, isHeadshot, lethal, damage) {
            const melee = /Kılıç|Kargı|Kalkan|Süngü|Hançer/.test(weaponName);
            sfx.playWeaponImpact(weaponName, isHeadshot, lethal);
            impactHoldSeconds = Math.max(impactHoldSeconds, lethal ? 0.052 : melee ? 0.036 : isHeadshot ? 0.032 : 0.019);
            player.shakeIntensity = Math.max(player.shakeIntensity, lethal ? 0.26 : isHeadshot ? 0.22 : melee ? 0.16 : 0.105);
            player.cameraImpactPitch += lethal ? 0.022 : isHeadshot ? 0.016 : 0.009;
            player.cameraImpactYaw += (Math.random() - 0.5) * (lethal ? 0.026 : 0.015);
            player.weaponKick = Math.max(player.weaponKick, melee ? 0.23 : 0.14);
            showImpactScreen(isHeadshot, lethal, melee);
        }

        function triggerHitmarker(isHeadshot = false, lethal = false, playTone = true) {
            if(playTone)sfx.playHitmarker(isHeadshot);
            const hm = document.getElementById('hitmarker');
            hm.classList.toggle('hitmarker-head', isHeadshot);
            hm.classList.toggle('hitmarker-kill', lethal);
            hm.classList.remove('impact-marker-pop');
            void hm.offsetWidth;
            hm.classList.add('impact-marker-pop');
            hm.style.opacity = '1';
            clearTimeout(hitmarkerTimeout);
            hitmarkerTimeout = setTimeout(() => {
                hm.style.opacity = '0';
            }, lethal ? 230 : 175);
        }

        function showMedal(title, subtitle, colorClasses = 'bg-amber-600 border-amber-300') {
            const container = document.getElementById('medal-container');
            if (!container) return;
            const medal = document.createElement('div');
            medal.className = `medal-anim ${colorClasses} border-2 px-3.5 py-1 rounded-lg shadow-xl flex flex-col items-center krunker-text`;
            medal.innerHTML = `
                <div class="text-xs sm:text-sm font-black tracking-wider text-white">${title}</div>
                <div class="text-[10px] font-bold text-amber-200">${subtitle}</div>
            `;
            container.replaceChildren(medal);
            setTimeout(() => medal.remove(), 1800);
        }

        function showFriendlyLaneBlocked(){
            addScorePopup('DOST ATEŞ HATTINDA', 'text-sky-300');
        }

