import assert from 'node:assert/strict';
export function yt01Quality(value='medium'){
 assert.ok(['low','medium','high'].includes(value),'invalid KTK_QUALITY');return value;
}
export function isSoftwareOrVirtual(renderer){
 return typeof renderer!=='string'||!renderer.trim()||/swiftshader|llvmpipe|softpipe|software|microsoft basic render|warp|virtualbox|vmware|virtual gpu|virgl|lavapipe/i.test(renderer);
}
export async function yt01Launch(chromium,env){
 const backend=env.KTK_BACKEND||'swiftshader';
 assert.ok(['swiftshader','hardware'].includes(backend),'invalid KTK_BACKEND');
 const common=['--disable-background-timer-throttling','--disable-renderer-backgrounding'];
 return chromium.launch(backend==='hardware'?{channel:env.KTK_BROWSER||'chrome',headless:false,args:common}:{args:['--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage',...common]});
}
export async function yt01Environment(page,env){
 const info=await page.evaluate(()=>{
   const gl=renderer.getContext(),ext=gl.getExtension('WEBGL_debug_renderer_info');
   return {userAgent:navigator.userAgent,renderer:ext?gl.getParameter(ext.UNMASKED_RENDERER_WEBGL):null,vendor:ext?gl.getParameter(ext.UNMASKED_VENDOR_WEBGL):null,width:innerWidth,height:innerHeight,dpr:devicePixelRatio};
 });
 const hardware=env.KTK_BACKEND==='hardware';
 if(hardware)assert.ok(!isSoftwareOrVirtual(info.renderer),'physical-GPU request cannot use missing/software/virtual renderer identity');
 return {...info,requestedBackend:hardware?'hardware':'swiftshader',softwareOrVirtual:isSoftwareOrVirtual(info.renderer),physicalDeviceVerified:false};
}
