// Keep a little feathered edge, ignoring nearly transparent compression noise.
export function alphaBounds(data,w,h,threshold=24,padding=2) {
  let left=w,top=h,right=-1,bottom=-1;
  for(let y=0;y<h;y++) for(let x=0;x<w;x++) {
    if(data[(y*w+x)*4+3]<threshold) continue;
    left=Math.min(left,x); right=Math.max(right,x);
    top=Math.min(top,y); bottom=Math.max(bottom,y);
  }
  if(right<0) return null;
  left=Math.max(0,left-padding); top=Math.max(0,top-padding);
  right=Math.min(w-1,right+padding); bottom=Math.min(h-1,bottom+padding);
  return {x:left,y:top,w:right-left+1,h:bottom-top+1};
}
