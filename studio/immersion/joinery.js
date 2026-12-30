// Added after the original schedule so stored V24 surface edits keep their IDs.
export const detailNames={
 Glazing:'玻璃压条',Track:'滑轨',Latch:'门锁及拉手',Post:'柱脚与连接件',
 Eaves:'檐口收边',Joint:'木饰面接缝',Sink:'水槽',Tap:'龙头',Oven:'烤箱',Hob:'电磁灶',
 Cabinet:'橱柜',Table:'餐桌支撑',Chair:'餐椅横撑',Shelf:'搁板托架',Sofa:'沙发底座'
}
export function joinery(add){
 function part(group,finish,...dims){add(group,finish,...dims)}
 // All raised runners stop at the end of the glazed bay. The next bay is open.
 for(const z of [-3.5,-2.5,-1.5,-.5]){
  for(const y of [.287,2.945])part('Glazing','metal',4.91,y,z,.068,.06,.94)
  for(const y of [.323,2.909])part('Glazing','dark',4.91,y,z,.047,.012,.932)
  for(const dz of [-.465,.465])part('Glazing','dark',4.91,1.616,z+dz,.048,2.574,.012)
 }
 for(const x of [4.884,4.991]){
  part('Track','steel',x,.261,-2,.011,.008,3.94)
  part('Track','dark',x,2.971,-2,.017,.014,3.94)
 }
 for(const z of [-3,-1,-.09]){
  part('Latch','metal',4.862,1.32,z,.014,.706,.051)
  for(const y of [1.04,1.6]){
   part('Latch','steel',4.805,y,z,.008,.012,.012)
   part('Latch','dark',4.969,y,z,.036,.026,.026)
  }
  part('Latch','metal',4.997,1.32,z,.024,.61,.027)
  part('Latch','dark',4.853,.873,z,.032,.112,.046)
  part('Latch','steel',4.834,.873,z,.006,.044,.012)
 }
 for(const z of [-8,-6,-4,-2,0,2,4,6]){
  part('Post','metal',4.95,2.976,z,.16,.084,.158)
  part('Post','dark',4.95,.282,z,.154,.09,.152)
  for(const y of [.28,2.97])part('Post','steel',4.867,y,z,.006,.019,.019)
 }
 for(const z of [-8.31,6.31]){
  part('Eaves','dark',6.59,3.16,z,7.5,.086,.049)
  part('Eaves','metal',6.59,3.107,z,7.5,.02,.061)
 }
 part('Eaves','metal',2.85,3.168,-1,.064,.054,14.68)
 part('Eaves','dark',2.887,3.095,-1,.027,.092,14.6)
 for(const z of [-5,-3,3,5]){
  for(const y of [.32,2.95])part('Joint','dark',5.096,y,z,.032,.07,1.92)
 }
 for(const z of [-7.9,-5.95,4.94,5.9])part('Joint','metal',7,2.981,z,3.84,.058,.036)
 for(const y of [.321,2.969])part('Joint','metal',8.891,y,-1,.028,.045,13.8)
 // Oak slider behind the store partition, with a track above the opening.
 part('Track','dark',6.365,2.613,-6.077,2.24,.064,.088)
 for(const x of [6.51,7.28]){
  part('Track','metal',x,2.547,-6.101,.058,.088,.019)
  part('Track','steel',x,2.539,-6.115,.022,.022,.009)
 }
 part('Latch','metal',6.445,1.31,-6.123,.03,.51,.054)

 // Sink cutout x 6.47–7.11, z -5.63–-5.23. Keep a continuous front edge.
 part('Sink','stone',6.30,1.104,-5.43,.34,.065,.4)
 part('Sink','stone',8.01,1.104,-5.43,1.8,.065,.4)
 part('Sink','stone',7.52,1.104,-5.1625,2.78,.065,.135)
 for(const x of [6.476,7.104]){
  part('Sink','steel',x,1.0405,-5.43,.012,.192,.4)
  part('Sink','steel',x,1.14,-5.43,.032,.007,.424)
 }
 for(const z of [-5.624,-5.236]){
  part('Sink','steel',6.79,1.0405,z,.616,.192,.012)
  part('Sink','steel',6.79,1.14,z,.596,.007,.032)
 }
 part('Sink','steel',6.79,.951,-5.48,.095,.006,.095)
 for(let i=-2;i<=2;i++)part('Sink','dark',6.79+i*.015,.955,-5.48,.007,.002,.066)
 part('Tap','steel',6.79,1.146,-5.692,.077,.019,.077)
 part('Tap','steel',6.79,1.467,-5.467,.031,.032,.031)
 part('Tap','metal',6.842,1.215,-5.692,.069,.026,.026)
 part('Tap','steel',6.875,1.265,-5.692,.014,.114,.022)
 for(let i=0;i<6;i++){
  const x=6.4+i*.45
  part('Cabinet','oak',x,2.253,-5.369,.441,.854,.022)
  part('Cabinet','metal',x,1.853,-5.353,.342,.018,.01)
  if(i!==3&&i!==4){
   for(const y of [.619,.861])part('Cabinet','dark',x,y,-5.161,.43,.008,.003)
  }
 }
 // Close the ends and back of the reveals without blocking the recessed sink.
 for(const x of [6.177,8.863])part('Cabinet','oak',x,.99675,-5.5,.018,.1495,.61)
 part('Cabinet','dark',7.52,.99675,-5.205,2.66,.1495,.016)
 part('Cabinet','dark',7.52,2.25,-5.814,2.69,.87,.023)
 for(const x of [7.863,8.257])for(const z of [-5.545,-5.337]){
  part('Hob','steel',x,1.153,z,.102,.001,.002)
  part('Hob','steel',x,1.153,z,.002,.001,.102)
 }
 for(let i=0;i<7;i++)part('Hob','steel',7.94+i*.04,1.153,-5.224,.019,.001,.003)
 part('Oven','slate',8.06,.731,-5.134,.739,.292,.011)
 part('Oven','metal',8.06,.573,-5.13,.74,.014,.014)
 for(const x of [7.78,8.34])part('Oven','steel',x,.914,-5.126,.046,.046,.026)
 for(let i=0;i<8;i++)part('Oven','steel',7.871+i*.054,.911,-5.137,.038,.006,.004)
 for(const z of [-2.7,.7])part('Table','oak',7,.854,z,.95,.105,.05)
 for(const x of [6.48,7.52])part('Table','oak',x,.854,-1,.05,.105,3.31)
 for(const x of [6,8])for(const z of [-2.4,-1.5,-.6,.3]){
  const family='chair-'+x+'-'+z
  for(const dx of [-.19,.19])part('Chair','oak',x+dx,.418,z,.027,.039,.338,family)
  part('Chair','metal',x,.418,z,.353,.024,.026,family)
 }
 for(const y of [1.75,2.23])for(const x of [5.49,6.73,7.97]){
  part('Shelf','metal',x,y-.037,4.714,.028,.024,.198)
  part('Shelf','metal',x,y-.117,4.841,.028,.184,.06)
 }
 part('Sofa','dark',6.4,.285,4.25,2.105,.096,.762,'sofa')
}
