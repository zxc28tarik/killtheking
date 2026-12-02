        function syncFieldPolearmVisual(){
            const p=viewmodels[1]?.userData.fieldPolearm;
            if(!p)return;
            const field=meadowBattleMode;
            p.shaft.scale.y=field?1.35:1;
            p.shaft.position.z=field?-1.36:-.98;
            const dz=field?-0.85:0;
            p.socketCollar.position.z=-1.86+dz;
            p.tassel.position.z=-1.74+dz;
            p.halberdAxe.position.z=-1.96+dz;
            p.rearFluke.position.z=-1.96+dz;
            p.tip.position.z=-2.28+dz;
            p.spearVisualTip.position.z=-2.59+dz;
        }
