import {createHash} from 'node:crypto'
import {build} from 'esbuild'
import {readFileSync as read,writeFileSync as write} from 'node:fs'
const root='assets/gardens/red-hill/'
const {outputFiles}=await build({entryPoints:['immersion/garden.js'],bundle:true,minify:true,format:'iife',write:false,legalComments:'inline'})
const bundle='/*! '+read('node_modules/three/LICENSE','utf8')+' */\n'+outputFiles[0].text
const revision=createHash('sha256').update(bundle).digest('hex').slice(0,12)
const shell=read('immersion/index.html','utf8')
const models=Object.fromEntries(['Lounge','Boulder','Planter','Bollard','Lomandra'].map(n=>[n,read(root+'models/'+n+'.glb','base64')]))
for(const zh of [false,true])for(const showroom of [false,true]){
 const base=zh?'../':''
 const path=(zh?'zh/':'')+(showroom?'showroom.html':'red-hill.html')
 if(showroom)write('release/'+path.replace('showroom','showroom-legacy'),read('release/'+path))
 const page=shell.replace('Garden walk',showroom?(zh?'庭院沙盘':'Garden model'):'Garden walk').replace('en-AU',zh?'zh-CN':'en-AU').replace('Garden walk',zh?'庭院漫游':'Garden walk')
 write('release/'+path+'.http',page.replace('<script>/*APP*/</script>', '<script>const files={showroom:'+showroom+',base:"'+base+root+'"}</script><script src="'+base+'assets/red-hill-3d.js?v='+revision+'"></script>'))
 for(const dir of ['release','dist']){
  const assets={showroom,models,photo:'data:image/webp;base64,'+read(root+'red-hill.webp','base64')}
  write(dir+'/'+path,page.replace('/*APP*/',()=> 'const files='+JSON.stringify(assets)+';'+bundle))
 }
}
// Serve binaries separately on HTTP so the browser can cache them between languages.
write('release/assets/red-hill-3d.js',bundle)
