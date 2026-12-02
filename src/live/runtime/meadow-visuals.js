const KTKMeadowNaturalLighting=(function(){
 'use strict';
 const PRESETS=Object.freeze([
  Object.freeze({name:'warm-daylight',top:'#769bb6',mid:'#b3cbd0',
   horizon:'#dec7a7',fog:0xb2bdb2,density:.00052,
   sun:0xffddab,sunIntensity:1.12,sunPos:[60,95,40],
   hemi:0xd8e9e8,ground:0x657059,hemiIntensity:.76,exposure:.91}),
  Object.freeze({name:'clear-day',top:'#5493c7',mid:'#afd6de',
   horizon:'#dbe2ce',fog:0xb5c9c2,density:.00046,
   sun:0xfff0d5,sunIntensity:1.18,sunPos:[65,112,44],
   hemi:0xe0eff0,ground:0x66785e,hemiIntensity:.80,exposure:.94}),
  Object.freeze({name:'blue-hour',top:'#192c49',mid:'#435c72',
   horizon:'#84909a',fog:0x566b7c,density:.00072,
   sun:0x9ab7df,sunIntensity:.58,sunPos:[-50,72,-36],
   hemi:0x9caac8,ground:0x303b35,hemiIntensity:.47,exposure:1.04})
 ]);
 function apply(THREE,environment,idx){
  const {scene,renderer,sunLight,hemiLight,skyDomeMesh,
   sunDiscMesh,sunHaloMesh,createSkyGradientTexture}=environment||{};
  if(!THREE?.Color||!scene?.fog||!renderer||!sunLight||
     !hemiLight||!skyDomeMesh||!createSkyGradientTexture)
   throw Error('Complete native G5.4 atmosphere required');
  const p=PRESETS[((idx%PRESETS.length)+PRESETS.length)%PRESETS.length];
  refreshSkyGradient(skyDomeMesh,createSkyGradientTexture,p.top,p.mid,p.horizon);
  scene.background.setHex(p.fog);
  scene.fog.color.setHex(p.fog);
  scene.fog.density=p.density;
  sunLight.color.setHex(p.sun);sunLight.intensity=p.sunIntensity;
  sunLight.position.set(...p.sunPos);
  hemiLight.color.setHex(p.hemi);
  hemiLight.groundColor.setHex(p.ground);
  hemiLight.intensity=p.hemiIntensity;
  renderer.toneMappingExposure=p.exposure;
  if(sunDiscMesh&&sunHaloMesh){
   const vector=new THREE.Vector3(...p.sunPos).normalize().multiplyScalar(195);
   sunDiscMesh.position.copy(vector);
   sunHaloMesh.position.copy(vector);
   sunHaloMesh.material.color.setHex(p.sun);
  }
  return {name:p.name,exposure:p.exposure,fogDensity:p.density,
   hemisphere:p.hemiIntensity,sky:p.top};
 }
 return Object.freeze({PRESETS,apply});
})();

/* MAP2: natural grassland surface color treatment.
 * Cosmetic only. Preserves native G5.4 floor, navigation and collision data.
 * The accepted tiled grass CanvasTexture remains on the original mesh.
 */
const KTKMeadowSurfaceVisual=(function(){
 'use strict';
 function hash(x,y){
   let n=Math.imul(x|0,374761393)^Math.imul(y|0,668265263)^0x6a09e667;
   n=Math.imul(n^(n>>>13),1274126177);
   return ((n^(n>>>16))>>>0)/4294967295;
 }
 function noise(x,y){
   const ix=Math.floor(x),iy=Math.floor(y),fx=x-ix,fy=y-iy;
   const sx=fx*fx*(3-2*fx),sy=fy*fy*(3-2*fy);
   const top=hash(ix,iy)*(1-sx)+hash(ix+1,iy)*sx;
   const bottom=hash(ix,iy+1)*(1-sx)+hash(ix+1,iy+1)*sx;
   return top*(1-sy)+bottom*sy;
 }
 const clamp=(x,a=0,b=1)=>Math.max(a,Math.min(b,x));
 const smooth=t=>{t=clamp(t);return t*t*(3-2*t);};
 function surfaceTint(x,z,half){
   if(!Number.isFinite(x)||!Number.isFinite(z)||!(half>0))
     throw Error('Invalid meadow color coordinate');
   // Warp the broad grass patches so they do not read as checkerboard tiles.
   const warpX=(noise(x*.0039+22,z*.0039-11)-.5)*92;
   const warpZ=(noise(x*.0047-47,z*.0047+31)-.5)*92;
   const bx=x+warpX,bz=z+warpZ;
   const broad=noise(bx*.0082,bz*.0082);
   const middle=noise(x*.023+31,z*.023-7);
   const fine=noise(x*.073-19,z*.073+61);
   const lush=smooth((broad*.67+middle*.33-.31)/.43);
   const dry=smooth((middle*.6+fine*.4-.60)/.28);
   // Narrow, almost imperceptible grass wear along a curving historic
   // crossing: low color contrast only; absolutely no new solid geometry.
   const pathZ=Math.sin(x*.009+1.7)*23+Math.sin(x*.023-1.1)*8;
   const path=smooth((14-Math.abs(z-pathZ))/13)*.13;
   const edge=smooth((Math.max(Math.abs(x),Math.abs(z))/half-.76)/.24);
   const r=clamp(.68+lush*.15+dry*.10+path*.20-edge*.05,.60,1.04);
   const g=clamp(.77+lush*.19-dry*.04-path*.12-edge*.03,.65,1.08);
   const b=clamp(.64+lush*.16-dry*.10-path*.17-edge*.04,.52,.98);
   return [r,g,b];
 }
 function apply(THREE,ground,spec,segments=144){
   if(!THREE?.PlaneGeometry||!THREE?.Float32BufferAttribute||
      !ground?.geometry||!ground?.material||!(spec?.linearScale>0)||
      !Number.isInteger(segments)||segments<16||segments>256)
     throw Error('Invalid G5.4 meadow ground for surface treatment');
   const size=112*spec.linearScale,half=size/2;
   const oldGeometry=ground.geometry;
   const geo=new THREE.PlaneGeometry(size,size,segments,segments);
   const pos=geo.getAttribute('position');
   const shades=new Float32Array(pos.count*3);
   for(let i=0;i<pos.count;i++){
     const x=pos.getX(i),z=-pos.getY(i);
     const rgb=surfaceTint(x,z,half);
     shades[3*i]=rgb[0];shades[3*i+1]=rgb[1];shades[3*i+2]=rgb[2];
   }
   geo.setAttribute('color',new THREE.Float32BufferAttribute(shades,3));
   ground.geometry=geo;
   ground.material.vertexColors=true;
   ground.material.needsUpdate=true;
   oldGeometry.dispose();
   ground.userData.ktkMeadowSurface=true;
   ground.userData.ktkSurfaceSegments=segments;
   return Object.freeze({
     vertices:pos.count,triangles:segments*segments*2,
     minWorldHeight:ground.position.y,
     unchangedPhysics:true
   });
 }
 return Object.freeze({apply,surfaceTint});
})();

/* MAP2-V13 — distant low-poly rolling hills; pure visual backdrop.
 * Builds only outside the playable/physical meadow perimeter.
 * No colliders, no terrain height overrides, no hit detection changes.
 */
const KTKMeadowHorizon=(function(){
 'use strict';
 const TAU=Math.PI*2;
 const fractal=t=>Math.sin(t*3.0+.7)*.38+
   Math.sin(t*7.0+2.2)*.22+Math.sin(t*13.0-1.6)*.13;
 function height(theta,ring){
   if(ring===0)return -8;
   const wave=fractal(theta);
   const distant=Math.max(0,Math.sin(theta*2.4-.6))*.28;
   const base=[-8,3,38,74,46][ring];
   const scale=[0,1,18,31,21][ring];
   return base+wave*scale+distant*scale;
 }
 function build(THREE,scene,spec){
   if(!THREE?.BufferGeometry||!THREE?.MeshStandardMaterial||
      !THREE?.Float32BufferAttribute||!scene?.add||
      !(spec?.half>0))throw Error('MAP2 3D scene and meadow spec required');
   const SEG=64,steps=4,inner=spec.half+55;
   const ringOffsets=[55,135,235,395,605];
   const geom=new THREE.BufferGeometry();
   const pos=new Float32Array((SEG+1)*(steps+1)*3);
   const colors=new Float32Array(pos.length);
   const index=[];
   const pal=[
     [.39,.50,.32], // foreground olive grass
     [.46,.54,.36],
     [.44,.51,.38],
     [.39,.47,.39],
     [.43,.49,.43]
   ];
   for(let r=0;r<=steps;r++){
     for(let j=0;j<=SEG;j++){
       const theta=TAU*j/SEG;
       // Slight radial scallops prevent a perfectly round artificial border.
       const edgeRadius=spec.half/Math.max(Math.abs(Math.cos(theta)),Math.abs(Math.sin(theta)));
       const rad=edgeRadius+ringOffsets[r]+(r===0?0:Math.sin(theta*5.5+1.2)*11);
       const y=height(theta,r);
       const i=r*(SEG+1)+j;
       pos[3*i]=Math.cos(theta)*rad;
       pos[3*i+1]=y;
       pos[3*i+2]=Math.sin(theta)*rad;
       const shade=1+Math.sin(theta*11.0+r)*.035;
       for(let c=0;c<3;c++)colors[3*i+c]=pal[r][c]*shade;
     }
   }
   for(let r=0;r<steps;r++)for(let j=0;j<SEG;j++){
     const a=r*(SEG+1)+j,b=a+1,c=(r+1)*(SEG+1)+j,d=c+1;
     index.push(a,b,c,b,d,c);
   }
   geom.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));
   geom.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));
   geom.setIndex(index);
   geom.computeVertexNormals();
   const mat=new THREE.MeshStandardMaterial({
     color:0xffffff,vertexColors:true,roughness:1,metalness:0,
     side:THREE.DoubleSide
   });
   const hills=new THREE.Mesh(geom,mat);
   hills.name='KTK_MAP2_DISTANT_ROLLING_HILLS_VISUAL_ONLY';
   hills.castShadow=false;hills.receiveShadow=true;
   hills.frustumCulled=false;
   scene.add(hills);
   return {
     mesh:hills,innerRadius:inner,outerClearance:ringOffsets[4],
     triangles:index.length/3,vertices:pos.length/3,
     dispose(){
       scene.remove(hills);geom.dispose();mat.dispose();
     }
   };
 }
 return Object.freeze({build});
})();

/* KTK-SIEGE-SESSION-02 — genuine G5.4 outcome in the original ArenaMatch UI.
 * The original 28 combat/renderer scripts are never modified. This adapter
 * changes only final match lifecycle ownership and the result metadata.
 */
