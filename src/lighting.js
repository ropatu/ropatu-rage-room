import * as T from 'three'
import {Reflector} from 'three/addons/objects/Reflector.js'
import {tex,v,PI} from './art.js'

// Trace the room envelope from a lattice of probes. The first-order directional
// moments let either side of a moving object see a different amount of bounce.
const nx=21,ny=11,nz=20
function volume(){
 const tex=new T.Data3DTexture(new Uint8Array(nx*ny*nz*4),nx,ny,nz)
 tex.format=T.RGBAFormat;tex.type=T.UnsignedByteType
 tex.minFilter=tex.magFilter=T.LinearFilter
 tex.unpackAlignment=1
 return tex
}
const direct=volume(),reflected=volume()
const injected=new WeakSet()
const dirt=tex('dirty_concrete_diff_1k.jpg')
const abrasions=tex('green_metal_rust_rough_1k.jpg',1,1,false)
const rays=Array.from({length:80},(_,i)=>{
 const y=(i+.5)/40-1,r=Math.sqrt(1-y*y)
 return [r*Math.sin(2.399963*i),y,r*Math.cos(2.399963*i)]
})
function aperture(x,y,z){
 return y>.85&&y<3.064&&((x<-3.594&&z<2.44)||(z<-1.459&&x<-.677))
}
function storeMoment(data,o,intensity,x,y,z){
 data[o]=Math.min(255,Math.round(255*intensity/rays.length))
 const weight=125/Math.max(.01,intensity)
 data[o+1]=128+x*weight;data[o+2]=128+y*weight;data[o+3]=128+z*weight
}
export function bake(stage,day){
 const sun=stage.sun.position.clone().sub(stage.sun.target.position).normalize()
 let o=0
 for(let k=0;k<nz;k++)for(let j=0;j<ny;j++)for(let i=0;i<nx;i++,o+=4){
   const x=-3.64+(i+.5)*7.28/nx,y=(j+.5)*3.5/ny,z=-1.47+(k+.5)*6.78/nz
   let a=0,ax=0,ay=0,az=0,b=0,bx=0,by=0,bz=0
   for(const [u,w,h] of rays){
     const tx=((u<0?-3.64:3.64)-x)/u,ty=((w<0?0:3.5)-y)/w,tz=((h<0?-1.47:5.31)-z)/h
     const d=Math.min(tx,ty,tz),px=x+d*u,py=y+d*w,pz=z+d*h
     if(aperture(px,py,pz)){
       const sky=w>0?1:.46
       a+=sky;ax+=sky*u;ay+=sky*w;az+=sky*h
     }else{
       const lambert=d===tx?-Math.sign(u)*sun.x:d===ty?-Math.sign(w)*sun.y:-Math.sign(h)*sun.z
       if(lambert<=0)continue
       const travel=Math.min((-3.64-px)/sun.x,(3.5-py)/sun.y,((sun.z<0?-1.47:5.31)-pz)/sun.z)
       if(!aperture(px+travel*sun.x,py+travel*sun.y,pz+travel*sun.z))continue
       const weight=lambert*(d===ty?.47:.84)
       b+=weight;bx+=weight*u;by+=weight*w;bz+=weight*h
     }
   }
   storeMoment(direct.image.data,o,a,ax,ay,az)
   storeMoment(reflected.image.data,o,b,bx,by,bz)
 }
 direct.needsUpdate=reflected.needsUpdate=true
 bounceColor.value.set(day?0xffb169:0x8abefb).multiplyScalar(day?6.9:2.3)
 skyColor.value.set(day?0xbad8ff:0x679cdf).multiplyScalar(day?3.15:1.94)
}
const skyColor={value:new T.Color()},bounceColor={value:new T.Color()}
export function illuminate(scene){
 scene.traverse(o=>{
   const m=o.material
   if(!m?.isMeshStandardMaterial||injected.has(m))return
   injected.add(m)
   m.onBeforeCompile=s=>{
     Object.assign(s.uniforms,{dustMap:{value:dirt},scrapeMap:{value:abrasions},probeSky:{value:direct},probeBounce:{value:reflected},skyColor,bounceColor})
     s.vertexShader='varying vec2 wearUV; varying vec3 probeWorld;\n'+s.vertexShader.replace('#include <project_vertex>',
       '#include <project_vertex>\n wearUV=uv; probeWorld=(modelMatrix*vec4(transformed,1.)).xyz;')
     s.fragmentShader=`
       uniform highp sampler3D probeSky,probeBounce;
       uniform vec3 skyColor,bounceColor;
       varying vec3 probeWorld;
       varying vec2 wearUV;
       uniform sampler2D dustMap, scrapeMap;
       float irradianceAt(vec4 coeff,vec3 n){
         return coeff.r*max(.08,1.+1.63*dot((coeff.gba-.502)*2.04,n));
       }
     `+s.fragmentShader.replace('#include <roughnessmap_fragment>',`
       #include <roughnessmap_fragment>
       // Micro-scratches follow each object's UVs as it tumbles.
       vec2 coord=wearUV*vec2(.79,.93)+vec2(.07,.034);
       float dust=texture2D(dustMap,coord).g;
       float mottling=texture2D(scrapeMap,coord).r;
       vec2 edge=min(wearUV,1.-wearUV);
       float scuff=(1.-smoothstep(.0,.027,min(edge.x,edge.y)))*smoothstep(.23,.55,dust);
       diffuseColor.rgb*=clamp(.71+dust*.69,.61,1.16);
       diffuseColor.rgb+=vec3(.093,.079,.055)*scuff;
       roughnessFactor=clamp(roughnessFactor+.16*(mottling-.49)+.13*(dust-.4),.08,1.);
     `).replace('#include <lights_fragment_end>',`
       vec3 worldN=inverseTransformDirection(normal,viewMatrix);
       vec3 grid=(probeWorld+vec3(3.64,0.,1.47)+worldN*.08)/vec3(7.28,3.5,6.78);
       irradiance+=skyColor*irradianceAt(texture(probeSky,grid),worldN);
       irradiance+=bounceColor*irradianceAt(texture(probeBounce,grid),worldN);
       #include <lights_fragment_end>
     `)
   }
   m.needsUpdate=true
 })
}

// Separate planar pass for patches of damp concrete. Use two independent
// scales of the scanned surface to break up the edges and the reflected image.
export function puddles(scene){
 const shader={
   name:'WetConcrete',
   uniforms:{...Reflector.ReflectorShader.uniforms,grit:{value:null},bumps:{value:null}},
   vertexShader:`
     uniform mat4 textureMatrix;
     varying vec4 projected;
     varying vec2 st;
     varying vec3 viewRay;
     void main(){
       st=uv;projected=textureMatrix*vec4(position,1.);
       viewRay=(modelMatrix*vec4(position,1.)).xyz-cameraPosition;
       gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
     }
   `,
   fragmentShader:`
     varying vec4 projected;
     varying vec2 st;
     varying vec3 viewRay;
     uniform sampler2D grit,bumps,tDiffuse;
     void main(){
       float level=texture2D(grit,st*1.51).r*.78+texture2D(grit,st*6.63).r*.22;
       float wet=1.-smoothstep(.237,.36,level);
       vec2 offset=texture2D(bumps,st*2.65).rg-.502;
       float f=pow(1.-abs(normalize(viewRay).y),4.);
       vec2 p=projected.xy/projected.w+offset*mix(.054,.008,wet);
       vec3 refl=texture2D(tDiffuse,p).rgb;
       gl_FragColor=vec4(min(refl,vec3(3.1)),(.045+wet*.81)*(.13+.81*f));
     }
   `
 }
 const o=new Reflector(new T.PlaneGeometry(7.42,6.94),{textureWidth:672,textureHeight:432,multisample:0,clipBias:.0005,shader})
 o.material.uniforms.grit.value=tex('dirty_concrete_diff_1k.jpg')
 o.material.uniforms.bumps.value=tex('concrete_floor_damaged_01_nor_gl_1k.jpg',1,1,false)
 o.material.transparent=true;o.material.depthWrite=false
 o.rotation.x=-PI/2;o.position.set(0,.001,1.92)
 o.renderOrder=-2;scene.add(o)
 return o
}
