import * as T from 'three'

export function poolSurface(water){
 water.uniforms.skyTint={value:new T.Color()}
 water.uniforms.time={value:0}
 water.uniforms.sunlight={value:0}
 const pos='varying vec3 pointOnWater;\n'
 water.vertexShader=pos+water.vertexShader.replace('vUv =','pointOnWater=(modelMatrix*vec4(position,1.)).xyz; vUv =')
 water.fragmentShader=pos+'uniform vec3 skyTint; uniform float time, sunlight;\n'+water.fragmentShader.replace('vec4 base = texture2DProj( tDiffuse, vUv );',`
 vec2 p=pointOnWater.xz;
 vec3 eye=normalize(cameraPosition-pointOnWater);
 float a=sin(dot(p,vec2(8.,16.))+time*1.2+sin(p.x*5.));
 float b=sin(dot(p,vec2(-13.,24.))-time*1.6+cos(p.y*6.));
 float c=cos(dot(p,vec2(31.,-9.))+time*2.+a);
 vec2 slope=vec2(a-b+c,a+b*.6-c*.3);
 vec3 norm=normalize(vec3(slope.x*.024,1.,slope.y*.026));
 float fresnel=isOrthographic?0.08:pow(1.-clamp(dot(eye,norm),0.,1.),3.);
 vec2 uv=clamp(vUv.xy/vUv.w+slope*vec2(.0019,.004),.001,.999);
 vec4 reflected=isOrthographic?vec4(0.):texture2D(tDiffuse,uv);
 vec3 sky=reflected.rgb+skyTint*(1.-reflected.a)*(.34+.47*fresnel);
 float edge=min(2.25-abs(p.x+.25),5.-abs(p.y-3.));
 vec2 tile=abs(fract(p*6.+slope*.07)-.5);
 float grout=smoothstep(.45,.5,max(tile.x,tile.y));

 vec3 bed=mix(vec3(.006,.065,.078),vec3(.018,.29,.31),sunlight);
 bed*= (.6+.4*smoothstep(0.,.52,edge))*(1.-.085*grout);
 float shelf=smoothstep(6.58,6.63,p.y+slope.y*.014);
 float stair=(1.-smoothstep(-1.,-.95,p.x))*smoothstep(5.31,5.35,p.y);
 bed+=vec3(.025,.085,.09)*max(shelf,stair);
 float lamps=exp(-3.5*length(vec2(2.-p.x,mod(p.y+1.25,2.5)-1.25)))*step(-.9,p.y)*step(p.y,5.9);
 vec3 poolColor=mix(bed,sky*vec3(.78,.91,.96),.18+.76*fresnel)+vec3(.27,.72,.74)*lamps*(1.-sunlight);
 float opacity=mix(.56,.21,max(shelf,stair))+.34*fresnel;
 `).replace('vec4( blendOverlay( base.rgb, color ), 1.0 )','vec4(poolColor,opacity)')
}

// Share wave time and direct sun with the actual tiled floor, steps and walls.
// Modulate direct light only, so objects casting shadows also break up the pattern.
export function underwater(tile,water){
 water.uniforms.beam={value:new T.Vector3()}
 tile.userData.submerged=true
 tile.onBeforeCompile=shader=>{
  shader.uniforms.waveClock=water.uniforms.time
  shader.uniforms.beam=water.uniforms.beam
  shader.vertexShader='varying vec3 submerged;\n'+shader.vertexShader.replace('#include <worldpos_vertex>',`
   #include <worldpos_vertex>
   submerged=(modelMatrix*vec4(transformed,1.)).xyz;`)
  shader.fragmentShader='varying vec3 submerged; uniform vec3 beam; uniform float waveClock;\n'+shader.fragmentShader.replace('#include <aomap_fragment>',`
   #include <aomap_fragment>
   float depth=max(0.,-.052-submerged.y);
   vec2 q=submerged.xz+beam.xz*depth*.7+submerged.y*vec2(.52,-.32);
   float t=waveClock*.83;
   vec2 cell=q*11.+1.16*sin(q.yx*6.2+vec2(t,-t))+.53*cos(q*8.1-t);
   float line=abs(sin(cell.x+t)+cos(cell.y-t)+.74*sin(cell.x-cell.y+t*.51));
   float width=.115+.06*depth;
   float caustic=1.-smoothstep(0.,width+fwidth(line)*.55,line);
   caustic*=1.-smoothstep(.3,1.3,fwidth(line));
   float power=beam.y*smoothstep(.0,.16,depth);
   reflectedLight.directDiffuse*=1.+power*(caustic*1.85-.12);
   vec3 transmission=exp(-vec3(.73,.24,.135)*depth);
   reflectedLight.directDiffuse*=transmission;
   reflectedLight.indirectDiffuse*=transmission;
  `)
 }
}

export function glazing(gl){
 gl.uniforms.skyTint={value:new T.Color()}
 gl.transparent=true;gl.depthWrite=false
 gl.vertexShader='varying vec3 pane;\n'+gl.vertexShader.replace('vUv =','pane=(modelMatrix*vec4(position,1.)).xyz; vUv =')
 gl.fragmentShader='uniform vec3 skyTint; varying vec3 pane;\n'+gl.fragmentShader.replace(
  'gl_FragColor = vec4( blendOverlay( base.rgb, color ), 1.0 );',`
  float incidence=abs(normalize(cameraPosition-pane).x);
  float grazing=pow(1.-clamp(incidence,0.,1.),5.);
  vec2 border=vec2(1.98,1.36)-abs(pane.zy-vec2(-2.,1.64));
  float seal=1.-smoothstep(.0,.038,min(border.x,border.y));
  vec3 reflected=base.rgb+skyTint*(1.-base.a)*(.34+.29*grazing);
  vec3 cool=mix(vec3(.82,.965,.98),vec3(1.),grazing);
  vec3 paneColor=reflected*cool+vec3(.006,.014,.014);
  gl_FragColor=isOrthographic?vec4(.15,.22,.23,.28):
   vec4(paneColor*(1.-.34*seal),min(.94,.17+.73*grazing+.14*seal));
  `)
}
