// All positions are in concept metres. This schedule is also used for the
// editable architectural study, before the web renderer batches the parts.
export function rooms(box){
 const part=(group,finish,...dims)=>box(...dims,finish,group)
 const cabinet=(finish,...dims)=>part('Kitchen',finish,...dims)
 let family='sofa'
 const seat=(finish,...dims)=>box(...dims,finish,'Lounge',family)
 const store=(finish,...dims)=>part('Store',finish,...dims)
 // Open kitchen along the north wall, clear of the end of the dining table.
 cabinet('dark',7.52,.3,-5.5,2.64,.14,.57)
 cabinet('oak',7.52,.646,-5.5,2.69,.552,.61)
 cabinet('stone',7.52,1.104,-5.7375,2.78,.065,.215)
 cabinet('stone',7.52,1.47475,-5.817,2.8,.6765,.046)
 for(let i=0;i<6;i++){
  const x=6.4+i*.45
  cabinet('wood',x,.72,-5.18,.439,.704,.035)
  cabinet('metal',x,1.028,-5.153,.29,.018,.025)
  cabinet('oak',x,2.25,-5.59,.443,.87,.42)
 }
 cabinet('warm',7.52,1.802,-5.47,2.65,.018,.025)
 cabinet('dark',6.79,.936,-5.43,.64,.017,.4)
 cabinet('steel',6.79,.945,-5.43,.616,.006,.376)
 cabinet('metal',6.79,1.324,-5.692,.035,.38,.035)
 cabinet('metal',6.79,1.5,-5.573,.035,.034,.25)
 cabinet('hob',8.06,1.1445,-5.43,.84,.016,.48)
 cabinet('dark',8.06,.768,-5.151,.81,.456,.024)
 cabinet('steel',8.06,.96,-5.113,.63,.023,.052)
 // A sliding oak door, recessed jambs and full height shelving.
 for(const x of [5.29,6.32])store('metal',x,1.39,-5.93,.055,2.32,.17)
 store('metal',5.805,2.54,-5.94,1.12,.08,.18)
 store('oak',6.895,1.396,-6.066,1.03,2.31,.06)
 store('metal',6.445,1.31,-6.029,.027,.51,.014)
 for(let j=0;j<5;j++)store('oak',7,.48+j*.48,-7.61,3.71,.048,.45)
 for(const x of [5.14,6.35,7.65,8.86])store('metal',x,1.45,-7.61,.04,2.43,.47)
 for(let j=0;j<8;j++)store(j%2?'linen':'slate',5.46+(j%4)*.91,.68+Math.floor(j/4)*.48,-7.6,.54,.34,.36)
 // Lounge and built-in library. The low table leaves a walkable aisle.
 seat('wood',6.4,.415,4.25,2.25,.17,.87)
 seat('linen',6.4,.91,4.63,2.26,.89,.21)
 for(let j=0;j<3;j++){
  const x=5.69+j*.71
  seat('linen',x,.589,4.14,.69,.20,.69)
  seat(j===1?'linen':'sage',x,.95,4.39,.67,.55,.22)
 }
 for(const x of [5.27,7.53])seat('linen',x,.689,4.25,.16,.65,.88)
 family='coffee'
 seat('wood',6.35,.4205,2.965,.97,.367,.44)
 seat('stone',6.35,.63,2.965,1.19,.052,.6)
 seat('sage',6.21,.671,2.95,.32,.03,.225)
 seat('linen',6.23,.6975,2.95,.27,.023,.19)
 family=''
 for(const y of [1.75,2.23])seat('oak',6.73,y,4.692,2.72,.05,.25)
 for(let j=0;j<15;j++)seat(['slate','sage','linen','wood'][j%4],5.51+j*.059,1.911,4.69,.053,.266,.169)
}
