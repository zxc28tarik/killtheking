// QA prototype only. Preserve the source arrays and relative draw order.
export function grassDrawSelection(array,count,tileSlots,tileVisible){
 if(array.length<count*16||tileSlots<=0||count!==tileSlots*tileVisible.length)throw Error('invalid grass tile layout');
 const slots=[];let blocked=0,outside=0;
 for(let i=0;i<count;i++){
  const k=i*16;
  const collapsed=[0,1,2,4,5,6,8,9,10].every(j=>array[k+j]===0)&&[12,13,14].every(j=>Number.isFinite(array[k+j]))&&array[k+3]===0&&array[k+7]===0&&array[k+11]===0&&array[k+15]===1;
  if(collapsed){blocked++;continue;}
  if(tileVisible[Math.floor(i/tileSlots)]===false){outside++;continue;}
  slots.push(i);
 }
 return {slots,blocked,outside};
}
export function grassPackPrefix(source,scratch,slots,stride){
 if(source.length!==scratch.length)throw Error('grass scratch capacity mismatch');
 for(let i=0;i<slots.length;i++){
  const k=slots[i]*stride;
  scratch.set(source.subarray(k,k+stride),i*stride);
 }
}
