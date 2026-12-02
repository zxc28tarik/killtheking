        // BUG09: bounded DOM pool; no per-hit timeout or layout-forcing reset.
        const DAMAGE_NUMBER_LIMIT=48,DAMAGE_NUMBER_NORMAL_LIMIT=40,DAMAGE_NUMBER_LIFETIME=850;
        const damageNumberFree=[],damageNumberActive=[];
        const damageNumberProjection=new THREE.Vector3();
        let damageNumberCreated=0,damageNumberDropped=0,damageNumberClipped=0;
        function releaseDamageNumber(index){
            const item=damageNumberActive[index];
            item.el.remove();
            damageNumberFree.push(item.el);
            const last=damageNumberActive.pop();
            if(index<damageNumberActive.length)damageNumberActive[index]=last;
        }
        function expireDamageNumbers(now){
            for(let i=damageNumberActive.length-1;i>=0;i--)
                if(damageNumberActive[i].expires<=now)releaseDamageNumber(i);
        }
        function clearDamageNumbers(){
            while(damageNumberActive.length)releaseDamageNumber(damageNumberActive.length-1);
        }
        function damageProjectionVisible(p){
            return Number.isFinite(p.x)&&Number.isFinite(p.y)&&Number.isFinite(p.z)&&
                p.x>=-1&&p.x<=1&&p.y>=-1&&p.y<=1&&p.z>=-1&&p.z<1;
        }
        window.ktkDamageNumberStatus=()=>({active:damageNumberActive.length,free:damageNumberFree.length,
            created:damageNumberCreated,dropped:damageNumberDropped,clipped:damageNumberClipped,limit:DAMAGE_NUMBER_LIMIT});
        function spawnFloatingDamage(worldPos, dmg, isHeadshot = false, extraTag = '') {
            camera.updateMatrixWorld();
            const proj=damageNumberProjection.copy(worldPos).project(camera);
            if(!damageProjectionVisible(proj)){damageNumberClipped++;return;}
            const now=performance.now();
            expireDamageNumbers(now);
            const limit=isHeadshot?DAMAGE_NUMBER_LIMIT:DAMAGE_NUMBER_NORMAL_LIMIT;
            if(damageNumberActive.length>=limit){damageNumberDropped++;return;}
            const container=document.getElementById('damage-numbers-container');
            if(!container)return;
            const sx=Math.max(0,Math.min(window.innerWidth,
                (proj.x*.5+.5)*window.innerWidth+(Math.random()-.5)*24));
            const sy=(-proj.y*.5+.5)*window.innerHeight;
            let el=damageNumberFree.pop();
            if(!el){el=document.createElement('div');damageNumberCreated++;}
            el._ktkDamageAlternate=!el._ktkDamageAlternate;
            el.className=`dmg-number krunker-text ${isHeadshot ? 'text-2xl sm:text-3xl text-rose-500' : 'text-lg sm:text-xl text-amber-300'}`;
            el.style.animationName=el._ktkDamageAlternate?'floatDmg':'floatDmgReuse';
            el.style.left=`${sx}px`;
            el.style.top=`${sy}px`;
            el.textContent=isHeadshot?`🎯 KRİTİK ${Math.round(dmg)}!`:`${extraTag}+${Math.round(dmg)}`;
            container.appendChild(el);
            damageNumberActive.push({el,expires:now+DAMAGE_NUMBER_LIFETIME});
        }

