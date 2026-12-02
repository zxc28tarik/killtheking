        // ============================================================================
        // 12. SPEED LINES & LIVE RADAR RENDERERS
        // ============================================================================
        const radarCanvas = document.getElementById('radar-canvas');
        const radarCtx = radarCanvas.getContext('2d');

        let speedLinesDrawn=false;
        function renderSpeedLines(displaySpeed) {
            if(speedLinesDrawn) speedLinesCtx.clearRect(0,0,speedLinesCanvas.width,speedLinesCanvas.height);
            speedLinesDrawn=displaySpeed>=130;
            if (!speedLinesDrawn) return;

            const alpha = Math.min(0.45, (displaySpeed - 130) / 110);
            const cx = speedLinesCanvas.width / 2;
            const cy = speedLinesCanvas.height / 2;
            const maxR = Math.hypot(cx, cy);

            speedLinesCtx.strokeStyle = `rgba(255, 255, 255, ${alpha})`;
            speedLinesCtx.lineWidth = 2;

            const t = performance.now() * 0.02;
            for (let i = 0; i < 28; i++) {
                const angle = (i / 28) * Math.PI * 2 + Math.sin(t + i) * 0.04;
                const innerR = maxR * (0.58 + (Math.sin(t * 2 + i * 3) * 0.08));
                speedLinesCtx.beginPath();
                speedLinesCtx.moveTo(cx + Math.cos(angle) * innerR, cy + Math.sin(angle) * innerR);
                speedLinesCtx.lineTo(cx + Math.cos(angle) * maxR, cy + Math.sin(angle) * maxR);
                speedLinesCtx.stroke();
            }
        }

        function renderRadar() {
            const w = radarCanvas.width;
            const h = radarCanvas.height;
            const cx = w / 2;
            const cy = h / 2;
            const half = arenaMap === 'meadow' ? ArenaMeadowLayout.HALF : nativeSiegeMode?312:42;
            const scale = (w / 2) / (half+4);

            radarCtx.clearRect(0, 0, w, h);

            // Outer wall square
            radarCtx.strokeStyle = 'rgba(255,255,255,0.22)';
            radarCtx.lineWidth = 2;
            radarCtx.strokeRect(cx-half*scale,cy-half*scale,
                half*2*scale,half*2*scale);

            // Jump Pads (Cyan)
            radarCtx.fillStyle = '#38bdf8';
            jumpPads.forEach(jp => {
                radarCtx.fillRect(cx + jp.x * scale - 2, cy + jp.z * scale - 2, 4, 4);
            });

            // Explosive Barrels (Orange)
            radarCtx.fillStyle = '#f97316';
            barrels.forEach(b => {
                if (b.active) {
                    radarCtx.beginPath();
                    radarCtx.arc(cx + b.pos.x * scale, cy + b.pos.z * scale, 2.6, 0, Math.PI * 2);
                    radarCtx.fill();
                }
            });

            // Show armies on the 300x-area radar during the bot-commanded battle.
            if(meadowBattleMode&&meadowBattleState){
                for(const soldier of meadowBattleState.soldiers){
                    if(!soldier.alive)continue;
                    radarCtx.fillStyle=soldier.team==='blue'?'#60a5fa':'#fb7185';
                    radarCtx.fillRect(cx+soldier.x*scale-1,cy+soldier.z*scale-1,2,2);
                }
            }
            // FFA all enemies red; TDM blue allies and red enemies.
            radarCtx.fillStyle = '#ef4444';
            if(!meadowBattleMode)bots.forEach(bot => {
                if (bot.dead) return;
                if (arenaMode === 'tdm') {
                    radarCtx.fillStyle = botTeam(bot) === 'blue' ? '#38bdf8' : '#ef4444';
                }
                const bx=cx+bot.mesh.position.x*scale,bz=cy+bot.mesh.position.z*scale;
                if(arenaMode==='tdm'&&botTeam(bot)==='blue'){
                    radarCtx.fillRect(bx-3,bz-3,6,6);
                }else{
                    radarCtx.beginPath();radarCtx.arc(bx,bz,3.2,0,Math.PI*2);radarCtx.fill();
                }
            });

            // Player position & FOV cone (Lime/Amber)
            const px = cx + player.pos.x * scale;
            const pz = cy + player.pos.z * scale;
            const lookAngle = -player.yaw - Math.PI / 2;

            radarCtx.fillStyle = 'rgba(250, 204, 21, 0.22)';
            radarCtx.beginPath();
            radarCtx.moveTo(px, pz);
            radarCtx.arc(px, pz, 18, lookAngle - 0.5, lookAngle + 0.5);
            radarCtx.closePath();
            radarCtx.fill();

            radarCtx.fillStyle = '#a3e635';
            radarCtx.beginPath();
            if(meadowBattleMode){
                radarCtx.arc(px,pz,3.5,0,Math.PI*2);
            }else{
                radarCtx.moveTo(px+Math.cos(lookAngle)*6,pz+Math.sin(lookAngle)*6);
                radarCtx.lineTo(px+Math.cos(lookAngle+2.45)*4,pz+Math.sin(lookAngle+2.45)*4);
                radarCtx.lineTo(px+Math.cos(lookAngle-2.45)*4,pz+Math.sin(lookAngle-2.45)*4);
                radarCtx.closePath();
            }
            radarCtx.fill();
        }

