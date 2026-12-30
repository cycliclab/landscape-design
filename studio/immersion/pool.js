export const poolSpec={left:-2.5,right:2,back:-2,front:8}
export function basin(box){
 const {left:l,right:r,back:b,front:f}=poolSpec
 const w=r-l,d=f-b,x=(l+r)/2,z=(b+f)/2
 const part=(finish,...dims)=>box(...dims,finish,'Pool')
 part('tile',x,-1.285,z,w+.32,.13,d+.32)
 for(const X of [l-.08,r+.08])part('tile',X,-.61,z,.16,1.22,d)
 for(const Z of [b-.08,f+.08])part('tile',x,-.61,Z,w+.32,1.22,.16)
 part('tile',x,-.731,f-.695,w, .978,1.39)
 for(let i=0;i<4;i++){
  const h=.79-i*.19
  part('tile',l+.76,-1.22+h/2,f-1.55-i*.32,1.52,h,.32)
 }
 for(const Z of [b-.108,f+.108])for(let i=0;i<7;i++)
  part('stone',l-.22+(i+.5)*(w+.44)/7,.014,Z,(w+.44)/7-.005,.055,.216)
 for(const X of [l-.108,r+.108])for(let i=0;i<12;i++)
  part('stone',X,.014,b+(i+.5)*d/12,.216,.055,d/12-.005)
 for(const Z of [0,2.5,5])part('warm',r-.012,-.51,Z,.025,.09,.235)
}
