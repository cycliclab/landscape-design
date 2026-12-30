import {poolSpec as pool} from './pool.js'

// Keep the original column order for saved finish edits. Clip at the coping,
// recessed channel and bottom step instead of burying tiles in the slab.
export const channel=[2.9885,3.0815],step=3.21,slab=3.625
export const poolView=[-2.88,1.38,8.62,.55,1.09,-4.8]
export function terrace(box){
 const west=pool.left-.22,east=pool.right+.22
 for(let i=-5;i<5;i++)for(let j=-8;j<9;j++){
  const beside=j>=pool.back&&j<pool.front
  if(beside&&i>=-2&&i<2)continue
  let l=i,r=i+1,b=j,f=j+1
  if(i< -2){
   const bay=(west+4.05)/3
   l=-4.05+(i+5)*bay;r=l+bay
  }else if(i<2){
   if(i===-2)l=west
   if(i===1)r=east
   if(j===pool.back-1)f=pool.back-.216
   if(j===pool.front)b=pool.front+.216
  }else if(j<6){
   const mid=(east+channel[0])/2
   ;[l,r]=[[east,mid],[mid,channel[0]],[channel[1],step]][i-2]
  }else if(i===2)l=east
  box((l+r)/2,-.075,(b+f)/2,r-l-.009,.15,f-b-.009)
 }
}
