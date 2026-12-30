// Pixel budgets are per frame. Ultra is always opt-in, including on high-DPI phones.
const profiles={
 eco:      {pixels:720000,ratio:1,shadow:1024,reflect:.5,idle:125},
 standard: {pixels:1900000,ratio:1.4,shadow:2048,reflect:1,idle:80},
 high:     {pixels:3200000,ratio:1.75,shadow:2048,reflect:1.5,idle:50},
 ultra:    {pixels:6000000,ratio:2,shadow:4096,reflect:2,idle:40}
}
export function budget(mode,width,height,dpr,limit,compact){
 const auto=mode==='auto'
 const key=auto?(compact?'eco':'standard'):mode
 const level=profiles[key]
 const density=auto?dpr:Math.max(dpr,level.ratio)
 const ratio=Math.min(density,level.ratio,Math.sqrt(level.pixels/(width*height)),limit/Math.max(width,height))
 return {...level,ratio,shadow:Math.min(limit,level.shadow)}
}

export function quality(renderer,sun,pool,glass,select){
 const limit=Math.min(renderer.capabilities.maxTextureSize,renderer.getContext().getParameter(renderer.getContext().MAX_RENDERBUFFER_SIZE))
 let current,signature
 function apply(){
  const compact=innerWidth<650||navigator.connection?.saveData||navigator.deviceMemory<=4
  const next=budget(select.value,innerWidth,innerHeight,devicePixelRatio,limit,compact)
  const key=[innerWidth,innerHeight,next.ratio,next.shadow,next.reflect].join('/')
  if(signature===key)return
  signature=key
  // setDrawingBufferSize updates the viewport once, without changing CSS size.
  renderer.setDrawingBufferSize(innerWidth,innerHeight,next.ratio)
  if(current?.shadow!==next.shadow){
   const shadow=sun.shadow
   shadow.mapSize.setScalar(next.shadow)
   shadow.map?.dispose();shadow.map=null
   renderer.shadowMap.needsUpdate=true
  }
  if(current?.reflect!==next.reflect){
   pool.getRenderTarget().setSize(768*next.reflect,512*next.reflect)
   glass.getRenderTarget().setSize(512*next.reflect,384*next.reflect)
  }
  current=next
 }
 select.addEventListener('input',apply)
 return {apply,get idle(){return current.idle}}
}
