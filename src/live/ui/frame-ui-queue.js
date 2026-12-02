        let fpsFrames = 0;
        let fpsTimer = 0;
        let radarRefreshElapsed = 1 / 30;
        // OPT15: multiple physics steps can occur before ONE rendered frame.
        // Keep the original simulated timers but only draw the final UI state.
        function createFrameUiQueue(){
            let speed=null,radar=false,score=false,team=false;
            const counts={speedRequests:0,radarRequests:0,scoreRequests:0,teamRequests:0,
                speedDraws:0,radarDraws:0,scoreDraws:0,teamDraws:0};
            return {
                speed(value){speed=value;counts.speedRequests++;},
                radar(){radar=true;counts.radarRequests++;},
                score(){score=true;counts.scoreRequests++;},
                team(){team=true;counts.teamRequests++;},
                clear(){speed=null;radar=false;score=false;team=false;},
                flush(drawSpeed,drawTeam,drawScore,drawRadar){
                    const s=speed,t=team,b=score,r=radar;
                    this.clear();
                    if(s!==null){drawSpeed(s);counts.speedDraws++;}
                    if(t){drawTeam();counts.teamDraws++;}
                    if(b){drawScore();counts.scoreDraws++;}
                    if(r){drawRadar();counts.radarDraws++;}
                },
                status:()=>({...counts})
            };
        }
        const frameUiQueue=createFrameUiQueue();
        window.ktkFrameUiStatus=()=>frameUiQueue.status();
