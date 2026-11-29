// QA-only capture gate: keep the last real game frame stable for the compositor.
// Do not use this for FPS or natural match measurements. No production code changes.
export async function installCaptureGate(page){
 await page.addInitScript(()=>{
  const raf=window.requestAnimationFrame.bind(window);
  let hold=false,held=null,resolveHold=null;
  window.requestAnimationFrame=function(callback){
   if(callback.name!=='animate')return raf(callback);
   return raf(t=>{
    if(!hold){callback(t);return;}
    held=callback;resolveHold?.();resolveHold=null;
   });
  };
  window.__ktkFinalCapture={freeze:()=>new Promise((resolve,reject)=>{
   if(hold){reject(Error('capture gate already held'));return;}
   hold=true;
   const timer=setTimeout(()=>{hold=false;resolveHold=null;reject(Error('game frame did not reach capture gate'));},90000);
   resolveHold=()=>{clearTimeout(timer);resolve();};
  }),resume:()=>{
   hold=false;resolveHold=null;
   if(held){const callback=held;held=null;lastTime=performance.now();window.requestAnimationFrame(callback);}
  }};
 });
}
export async function withStableFrame(page,fn){
 await page.evaluate(()=>window.__ktkFinalCapture.freeze());
 try{return await fn();}finally{await page.evaluate(()=>window.__ktkFinalCapture.resume());}
}
export async function capturePng(page,path){
 const start=Date.now();const bytes=await page.screenshot({path,timeout:90000});
 if(bytes.length<8||bytes.subarray(0,8).toString('hex')!=='89504e470d0a1a0a')throw Error('Invalid screenshot PNG: '+path);
 return {path,ms:Date.now()-start,bytes:bytes.length};
}
