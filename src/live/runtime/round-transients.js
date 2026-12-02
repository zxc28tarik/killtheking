        function clearRoundTransients() {
            for(const p of particles)releaseParticle(p.mesh);
            for(const a of arrows)releaseArrow(a.mesh);
            for(const a of stuckArrows)releaseArrow(a.mesh);
            for(const h of flyingHelmets)scene.remove(h.mesh);
            particles.length=arrows.length=stuckArrows.length=flyingHelmets.length=0;
            skippedNormalEffects=skippedPriorityEffects=0;
            clearDamageNumbers();
        }

