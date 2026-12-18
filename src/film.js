import * as T from 'three'

// Reconstruct camera-space samples from the same depth buffer used for the room.
// A short-radius obscurance pass adds contact shading under moving fragments.
export function film(renderer,camera,sun){
 const target=new T.WebGLRenderTarget(1,1,{
  depthTexture:new T.DepthTexture(1,1,T.UnsignedIntType),
  type:renderer.extensions.has('EXT_color_buffer_float')?T.HalfFloatType:T.UnsignedByteType,
  samples:2
 })
 const screen=new T.Scene(),lens=new T.OrthographicCamera(-1,1,1,-1,0,1)
 const px=new T.Vector2(),fov=new T.Vector2()
 const shader=new T.ShaderMaterial({
  uniforms:{
   sunlight:{value:sun.color},toWorld:{value:camera.matrixWorld},shadowMatrix:{value:sun.shadow.matrix},sunDepth:{value:null},sunStrength:{value:1},color:{value:target.texture},depth:{value:target.depthTexture},px:{value:px},tangent:{value:fov},clipRange:{value:new T.Vector2(camera.near,camera.far)}},
  vertexShader:`
   varying vec2 coord;
   void main(){coord=uv;gl_Position=vec4(position.xy,0.,1.);}
  `,
  fragmentShader:`
   varying vec2 coord;
   #include <packing>
   uniform sampler2D color,depth,sunDepth;
   uniform mat4 toWorld,shadowMatrix;
   uniform float sunStrength;
   uniform vec3 sunlight;
   float scattering(vec3 p,float jitter){
     vec3 ray=p*min(1.,8./length(p));
     vec3 start=(shadowMatrix*toWorld*vec4(0.,0.,0.,1.)).xyz;
     vec3 delta=(shadowMatrix*toWorld*vec4(ray/27.,0.)).xyz;
     vec3 at=start+delta*jitter;
     float lit=0.;
     for(int i=0;i<27;i++){
       float blocker=unpackRGBAToDepth(texture2D(sunDepth,at.xy));
       lit+=step(at.z,blocker);
       at+=delta;
     }
     return lit*length(ray)*sunStrength/27.;
   }
   uniform vec2 px,tangent,clipRange;
   float linearDepth(vec2 st){
     float d=texture2D(depth,st).x;
     return clipRange.x*clipRange.y/(clipRange.y+d*(clipRange.x-clipRange.y));
   }
   vec3 positionAt(vec2 st){
     return vec3((st*2.-1.)*tangent,-1.)*linearDepth(st);
   }
   float random(vec2 point){
     return fract(52.982*fract(dot(point,vec2(.06711056,.00583715))));
   }
   void main(){
     vec3 p=positionAt(coord);
     vec3 normal=normalize(cross(dFdx(p),dFdy(p)));
     float noise=random(gl_FragCoord.xy);
     float angle=noise*6.283;
     vec2 dir=vec2(cos(angle),sin(angle));
     float occ=0.;
     vec3 rgb=texture2D(color,coord).rgb;
     vec3 bloom=vec3(0.);
     float radius=clamp(.19/(-p.z*2.*tangent.y*px.y),9.,92.);
     for(int i=0;i<16;i++){
       float s=(float(i)+.5)/16.;
       vec2 uv=coord+dir*(1.4+s*s*radius)*px;
       vec3 delta=positionAt(uv)-p;
       float d=length(delta);
       occ+=max(0.,dot(normal,delta)/max(d,.0001)-.075)*(1.-smoothstep(.015,.27,d));
       vec3 sampleRGB=texture2D(color,coord+dir*px*(1.+s*13.)).rgb;
       bloom+=min(vec3(2.),max(vec3(0.),sampleRGB-.83));
       dir=mat2(-.73737,.67549,-.67549,-.73737)*dir;
     }
     rgb*=exp(-.196*occ);
     rgb+=bloom*.013;
     float haze=scattering(p,noise);
     rgb=rgb*exp(-.021*haze)+sunlight*haze*.066;
     rgb*=vec3(1.025,1.,.975);
     rgb=mix(rgb,vec3(dot(rgb,vec3(.25,.65,.1))),.074);
     gl_FragColor=vec4(rgb,1.);
     #include <tonemapping_fragment>
     #include <colorspace_fragment>
     gl_FragColor.rgb+=vec3((noise-.5)*.018);
   }
  `,
  depthTest:false,depthWrite:false
 })
 screen.add(new T.Mesh(new T.PlaneGeometry(2,2),shader))
 return scene=>{
   const {width:w,height:h}=renderer.domElement
   if(target.width!==w||target.height!==h){
    target.setSize(w,h);px.set(1/w,1/h)
    fov.set(camera.aspect,1).multiplyScalar(Math.tan(camera.fov*Math.PI/360))
   }
   renderer.setRenderTarget(target);renderer.clear();renderer.render(scene,camera)
   shader.uniforms.sunDepth.value=sun.shadow.map.texture
   shader.uniforms.sunStrength.value=sun.intensity/9
   renderer.setRenderTarget(null);renderer.clear();renderer.render(screen,lens)
 }
}
