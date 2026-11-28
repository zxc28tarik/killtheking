// QA-only spatial bins, not new gameplay zones or control points.
export function arenaRegion(x,z,feet,grounded){
 if(![x,z,feet].every(Number.isFinite))return 'invalid';
 if(!grounded&&feet>2.5)return 'airborne';
 if(feet>=6&&Math.max(Math.abs(x),Math.abs(z))>=37)return 'rampart';
 if(feet>=10&&Math.abs(x)<=13&&z>=-35&&z<=-21)return 'keep';
 if(feet>=3)return 'other-elevated';
 if(Math.abs(x)<=12&&z>=-12&&z<=14)return 'center';
 return 'courtyard';
}
export function tallyRegions(samples){
 const out={};
 for(const s of samples){
  const k=s.region;const r=out[k]??(out[k]={samples:0,observedFrameSeconds:0});
  r.samples++;r.observedFrameSeconds+=s.seconds;
 }
 return out;
}
