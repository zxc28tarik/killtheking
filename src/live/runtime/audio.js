        // ============================================================================
        // 1. PROCEDURAL WEB AUDIO SYNTHESIZER v3.0 (Rich 1600s Sound Effects)
        // ============================================================================
        class SoundFX {
            constructor() {
                this.ctx = null;
                this.master = null;
                this.volume = .8;this.battleContactAt=-Infinity;this.battleNoise=null;
            }
            setVolume(value) {
                this.volume = ArenaSettings.normalize({volume:value}).volume;
                if (this.master) this.master.gain.value = this.volume;
            }
            init() {
                if (!this.ctx) {
                    const AudioCtx = window.AudioContext || window.webkitAudioContext;
                    if (AudioCtx) {
                        this.ctx = new AudioCtx();
                        this.master = this.ctx.createGain();
                        this.master.gain.value = this.volume;
                        this.master.connect(this.ctx.destination);
                    }
                }
                if (this.ctx && this.ctx.state === 'suspended') {
                    this.ctx.resume();
                }
            }
            playMeleeSwing(pitchShift = 1.0) {
                if (!this.ctx) return;
                const now = this.ctx.currentTime;
                const bufferSize = Math.floor(this.ctx.sampleRate * 0.16);
                const buffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
                const data = buffer.getChannelData(0);
                for (let i = 0; i < bufferSize; i++) {
                    data[i] = (Math.random() * 2 - 1) * Math.sin((i / bufferSize) * Math.PI);
                }
                const noise = this.ctx.createBufferSource();
                noise.buffer = buffer;

                const filter = this.ctx.createBiquadFilter();
                filter.type = 'bandpass';
                filter.frequency.setValueAtTime(750 * pitchShift, now);
                filter.frequency.exponentialRampToValueAtTime(200, now + 0.15);

                const gain = this.ctx.createGain();
                gain.gain.setValueAtTime(0.38, now);
                gain.gain.exponentialRampToValueAtTime(0.01, now + 0.15);

                noise.connect(filter);
                filter.connect(gain);
                gain.connect((this.master || this.ctx.destination));
                noise.start(now);
            }
            playMetalClang() {
                if (!this.ctx) return;
                const now = this.ctx.currentTime;
                [520, 780, 1190].forEach((freq, idx) => {
                    const osc = this.ctx.createOscillator();
                    const gain = this.ctx.createGain();
                    osc.type = 'square';
                    osc.frequency.setValueAtTime(freq, now);
                    osc.frequency.exponentialRampToValueAtTime(freq * 0.85, now + 0.22);
                    gain.gain.setValueAtTime(0.12 / (idx + 1), now);
                    gain.gain.exponentialRampToValueAtTime(0.005, now + 0.22);
                    osc.connect(gain);
                    gain.connect((this.master || this.ctx.destination));
                    osc.start(now);
                    osc.stop(now + 0.22);
                });
            }
            playBowRelease(chargeRatio = 1.0) {
                if (!this.ctx) return;
                const now = this.ctx.currentTime;
                const osc = this.ctx.createOscillator();
                const gain = this.ctx.createGain();
                osc.type = 'triangle';
                osc.frequency.setValueAtTime(220 + chargeRatio * 140, now);
                osc.frequency.exponentialRampToValueAtTime(85, now + 0.18);
                gain.gain.setValueAtTime(0.38, now);
                gain.gain.exponentialRampToValueAtTime(0.01, now + 0.18);
                osc.connect(gain);
                gain.connect((this.master || this.ctx.destination));
                osc.start(now);
                osc.stop(now + 0.18);
            }
            playMusketBoom() {
                if (!this.ctx) return;
                const now = this.ctx.currentTime;
                const bufferSize = Math.floor(this.ctx.sampleRate * 0.5);
                const buffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
                const data = buffer.getChannelData(0);
                for (let i = 0; i < bufferSize; i++) {
                    data[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / bufferSize, 1.3);
                }
                const noise = this.ctx.createBufferSource();
                noise.buffer = buffer;

                const filter = this.ctx.createBiquadFilter();
                filter.type = 'lowpass';
                filter.frequency.setValueAtTime(1600, now);
                filter.frequency.exponentialRampToValueAtTime(120, now + 0.48);

                const gain = this.ctx.createGain();
                gain.gain.setValueAtTime(0.75, now);
                gain.gain.exponentialRampToValueAtTime(0.01, now + 0.48);

                noise.connect(filter);
                filter.connect(gain);
                gain.connect((this.master || this.ctx.destination));
                noise.start(now);

                const osc = this.ctx.createOscillator();
                const oscGain = this.ctx.createGain();
                osc.type = 'sawtooth';
                osc.frequency.setValueAtTime(160, now);
                osc.frequency.exponentialRampToValueAtTime(32, now + 0.28);
                oscGain.gain.setValueAtTime(0.55, now);
                oscGain.gain.exponentialRampToValueAtTime(0.01, now + 0.28);
                osc.connect(oscGain);
                oscGain.connect((this.master || this.ctx.destination));
                osc.start(now);
                osc.stop(now + 0.28);
            }
            playExplosion() {
                if (!this.ctx) return;
                const now = this.ctx.currentTime;
                const bufferSize = Math.floor(this.ctx.sampleRate * 0.85);
                const buffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
                const data = buffer.getChannelData(0);
                for (let i = 0; i < bufferSize; i++) {
                    data[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / bufferSize, 1.1);
                }
                const noise = this.ctx.createBufferSource();
                noise.buffer = buffer;

                const filter = this.ctx.createBiquadFilter();
                filter.type = 'lowpass';
                filter.frequency.setValueAtTime(900, now);
                filter.frequency.exponentialRampToValueAtTime(65, now + 0.82);

                const gain = this.ctx.createGain();
                gain.gain.setValueAtTime(0.9, now);
                gain.gain.exponentialRampToValueAtTime(0.01, now + 0.84);

                noise.connect(filter);
                filter.connect(gain);
                gain.connect((this.master || this.ctx.destination));
                noise.start(now);
            }
            playHitmarker(isHeadshot = false) {
                if (!this.ctx) return;
                const now = this.ctx.currentTime;
                const osc = this.ctx.createOscillator();
                const gain = this.ctx.createGain();
                osc.type = isHeadshot ? 'sine' : 'triangle';
                osc.frequency.setValueAtTime(isHeadshot ? 1400 : 840, now);
                osc.frequency.exponentialRampToValueAtTime(isHeadshot ? 2100 : 320, now + (isHeadshot ? 0.18 : 0.06));
                gain.gain.setValueAtTime(0.4, now);
                gain.gain.exponentialRampToValueAtTime(0.01, now + (isHeadshot ? 0.19 : 0.06));
                osc.connect(gain);
                gain.connect((this.master || this.ctx.destination));
                osc.start(now);
                osc.stop(now + (isHeadshot ? 0.19 : 0.06));
            }
            // Impact Design v1: layered blade/wood/armor transients rather than a single generic beep.
            playWeaponImpact(weaponName = '', isHeadshot = false, lethal = false) {
                if (!this.ctx) return;
                const now = this.ctx.currentTime;
                const melee = /Kılıç|Kargı|Kalkan|Süngü|Hançer/.test(weaponName);
                const bow = /Yay/.test(weaponName);
                const duration = melee ? 0.13 : bow ? 0.105 : 0.19;
                // Sharp physical initial contact (band-limited noise)
                const count = Math.floor(this.ctx.sampleRate * duration);
                const buffer = this.ctx.createBuffer(1, count, this.ctx.sampleRate);
                const out = buffer.getChannelData(0);
                for (let i = 0; i < count; i++) {
                    const t = i / count;
                    out[i] = (Math.random() * 2 - 1) * Math.pow(1 - t, melee ? 3.2 : 2.5);
                }
                const src = this.ctx.createBufferSource();
                src.buffer = buffer;
                const band = this.ctx.createBiquadFilter();
                band.type = 'bandpass';
                band.Q.value = melee ? 1.15 : 0.72;
                band.frequency.setValueAtTime(melee ? 1650 : bow ? 900 : 690, now);
                band.frequency.exponentialRampToValueAtTime(melee ? 580 : 240, now + duration);
                const g = this.ctx.createGain();
                g.gain.setValueAtTime(isHeadshot ? 0.25 : 0.18, now);
                g.gain.exponentialRampToValueAtTime(0.001, now + duration);
                src.connect(band); band.connect(g); g.connect((this.master || this.ctx.destination));
                src.start(now); src.stop(now + duration);

                // Lower 'body' of the hit, heavier for melee and finishing blows
                const tone = this.ctx.createOscillator();
                const body = this.ctx.createGain();
                tone.type = 'triangle';
                const base = melee ? 165 : bow ? 125 : 110;
                tone.frequency.setValueAtTime(base * (lethal ? 1.25 : 1), now);
                tone.frequency.exponentialRampToValueAtTime(58, now + 0.105);
                body.gain.setValueAtTime(lethal ? 0.14 : 0.095, now);
                body.gain.exponentialRampToValueAtTime(0.001, now + 0.12);
                tone.connect(body); body.connect((this.master || this.ctx.destination));
                tone.start(now); tone.stop(now + 0.125);
                if (lethal) {
                    const confirm = this.ctx.createOscillator();
                    const cg = this.ctx.createGain();
                    confirm.type = 'sine';
                    confirm.frequency.setValueAtTime(560, now + 0.035);
                    confirm.frequency.exponentialRampToValueAtTime(860, now + 0.15);
                    cg.gain.setValueAtTime(0.001, now);
                    cg.gain.setValueAtTime(0.075, now + 0.035);
                    cg.gain.exponentialRampToValueAtTime(0.001, now + 0.16);
                    confirm.connect(cg); cg.connect((this.master || this.ctx.destination));
                    confirm.start(now + 0.035); confirm.stop(now + 0.165);
                }
            }
            playPlayerHit() {
                if (!this.ctx) return;
                const now = this.ctx.currentTime;
                const osc = this.ctx.createOscillator();
                const gain = this.ctx.createGain();
                osc.type = 'sawtooth';
                osc.frequency.setValueAtTime(110, now);
                osc.frequency.exponentialRampToValueAtTime(48, now + 0.13);
                gain.gain.setValueAtTime(0.10, now);
                gain.gain.exponentialRampToValueAtTime(0.001, now + 0.14);
                osc.connect(gain); gain.connect((this.master || this.ctx.destination));
                osc.start(now); osc.stop(now + 0.145);
            }
            playArrowThud() {
                if (!this.ctx) return;
                const now = this.ctx.currentTime;
                const osc = this.ctx.createOscillator();
                const gain = this.ctx.createGain();
                osc.type = 'triangle';
                osc.frequency.setValueAtTime(140, now);
                osc.frequency.exponentialRampToValueAtTime(62, now + 0.085);
                gain.gain.setValueAtTime(0.095, now);
                gain.gain.exponentialRampToValueAtTime(0.001, now + 0.09);
                osc.connect(gain); gain.connect((this.master || this.ctx.destination));
                osc.start(now); osc.stop(now + 0.095);
            }
            playJumpPad() {
                if (!this.ctx) return;
                const now = this.ctx.currentTime;
                const osc = this.ctx.createOscillator();
                const gain = this.ctx.createGain();
                osc.type = 'sine';
                osc.frequency.setValueAtTime(180, now);
                osc.frequency.exponentialRampToValueAtTime(620, now + 0.26);
                gain.gain.setValueAtTime(0.35, now);
                gain.gain.exponentialRampToValueAtTime(0.01, now + 0.28);
                osc.connect(gain);
                gain.connect((this.master || this.ctx.destination));
                osc.start(now);
                osc.stop(now + 0.28);
            }
            // Actual non-player contact sounds, limited independently of personal hit feedback.
            playBattleContacts(events,state,listener,yaw){
                if(!this.ctx||this.ctx.state!=='running'||!this.volume||!events.length)return;
                const now=this.ctx.currentTime;
                if(now-this.battleContactAt<.16)return;
                let nearest=null;
                for(const e of events){
                    const attacker=e.fieldWeapon==='sword'?{type:'sword'}:state.soldiers[e.attackerId];
                    const mix=ArenaArmyRender.contactMix(e,attacker,listener,yaw);
                    if(mix&&(!nearest||mix.distance<nearest.distance))nearest=mix;
                }
                if(!nearest)return;
                this.battleContactAt=now;
                if(!this.battleNoise){
                    const n=Math.floor(this.ctx.sampleRate*.18);this.battleNoise=this.ctx.createBuffer(1,n,this.ctx.sampleRate);
                    const data=this.battleNoise.getChannelData(0);for(let i=0;i<n;i++)data[i]=(Math.random()*2-1)*(1-i/n);
                }
                const src=this.ctx.createBufferSource(),filter=this.ctx.createBiquadFilter(),gain=this.ctx.createGain();
                const profile={shield:[2100,.11,1.5],sword:[1300,.09,1.3],pike:[700,.10,.9],bow:[900,.065,.8],musket:[400,.16,.65]}[nearest.kind];
                src.buffer=this.battleNoise;filter.type='bandpass';filter.Q.value=profile[2];
                filter.frequency.value=Math.min(profile[0],nearest.cutoff);
                gain.gain.setValueAtTime(nearest.gain,now);gain.gain.exponentialRampToValueAtTime(.0001,now+profile[1]);
                src.connect(filter);filter.connect(gain);
                if(this.ctx.createStereoPanner){const pan=this.ctx.createStereoPanner();pan.pan.value=nearest.pan;gain.connect(pan);pan.connect(this.master||this.ctx.destination);}
                else gain.connect(this.master||this.ctx.destination);
                src.start(now);src.stop(now+profile[1]);
            }
            playReloadStep(step = 1) {
                if (!this.ctx) return;
                const now = this.ctx.currentTime;
                const osc = this.ctx.createOscillator();
                const gain = this.ctx.createGain();
                // Different timbres for the existing three UI stages; no timing changes.
                const profile=step===1?['triangle',260,125,.13,.08]:step===2?['triangle',180,68,.17,.12]:['square',880,420,.055,.09];
                osc.type=profile[0];osc.frequency.setValueAtTime(profile[1],now);
                osc.frequency.exponentialRampToValueAtTime(profile[2],now+profile[3]);
                gain.gain.setValueAtTime(profile[4],now);
                gain.gain.exponentialRampToValueAtTime(.001,now+profile[3]);
                osc.connect(gain);gain.connect(this.master||this.ctx.destination);
                osc.start(now);osc.stop(now+profile[3]);
            }
        }
        const sfx = new SoundFX();
        sfx.setVolume(gameSettings.volume);

