import * as T from 'three'
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
export const PI=Math.PI, v=(...a)=>new T.Vector3(...a)
let seed=3127
export const rand=()=> (seed=seed*16807%2147483647)/2147483647
export const range=(a,b)=>a+(b-a)*rand()
export const manager=new T.LoadingManager()
if(globalThis.offlineAssets)manager.setURLModifier(url=>globalThis.offlineAssets[url]||url)
const loader=new T.TextureLoader(manager)
const cache=new Map()
export function tex(name,x=1,y=1,srgb=true){
  const key=[name,x,y,srgb].join()
  if(cache.has(key)) return cache.get(key)
  const m=loader.load('/maps/'+name)
  if(srgb)m.colorSpace=T.SRGBColorSpace
  m.wrapS=m.wrapT=T.RepeatWrapping
  m.repeat.set(x,y); m.anisotropy=8;cache.set(key,m)
  return m
}
export function painted(w,h,paint){
  const c=document.createElement('canvas')
  c.width=w;c.height=h
  paint(c.getContext('2d'),w,h)
  const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=8
  return t
}
export const mat=(color,roughness=.65,metalness=0,more={})=>new T.MeshStandardMaterial({color,roughness,metalness,...more})
export const flat=(color,more={})=>new T.MeshBasicMaterial({color,...more})
export function scan(name,x=1,y=1,color=0xffffff,rough=1,metal=0,n=1){
  const get=k=>tex(name+'_'+k+'_1k.jpg',x,y,k==='diff')
  return mat(color,rough,metal,{map:get('diff'),normalMap:get('nor_gl'),normalScale:new T.Vector2(n,n),roughnessMap:get('rough')})
}
export function group(parent,x=0,y=0,z=0,ry=0){
  let g=new T.Group()
  parent.add(g);g.position.set(x,y,z);g.rotation.y=ry;return g
}
export function mesh(p,geo,m,x=0,y=0,z=0){
  const o=new T.Mesh(geo,m);o.position.set(x,y,z)
  o.castShadow=!m.transparent&&!m.isMeshBasicMaterial;o.receiveShadow=true
  p.add(o);return o
}
const cube=new T.BoxGeometry(),plane=new T.PlaneGeometry()
cube.userData.shared=plane.userData.shared=true
export function box(p,m,x,y,z,w,h,d,r=0){
  const o=mesh(p,r?new RoundedBoxGeometry(w,h,d,2,r):cube,m,x,y,z)
  if(!r)o.scale.set(w,h,d)
  return o
}
export function card(p,m,x,y,z,w,h,rx=0,ry=0){
  const o=mesh(p,plane,m,x,y,z);o.scale.set(w,h,1);o.rotation.set(rx,ry,0);o.castShadow=false;return o
}
export function cyl(p,m,x,y,z,r,h,r2=r,n=24){
  return mesh(p,new T.CylinderGeometry(r2,r,h,n),m,x,y,z)
}
export function rod(p,m,a,b,r,n=12){
  const d=v(...b).sub(v(...a)),c=d.clone().multiplyScalar(.5).add(v(...a))
  let o=cyl(p,m,...c.toArray(),r,d.length(),r,n)
  o.quaternion.setFromUnitVectors(v(0,1,0),d.normalize());return o
}
export function wire(p,m,pts,r=.009){
  return mesh(p,new T.TubeGeometry(new T.CatmullRomCurve3(pts.map(a=>v(...a))),pts.length*5,r,8),m)
}
export function lathe(p,m,pts,x=0,y=0,z=0){
  return mesh(p,new T.LatheGeometry(pts.map(a=>new T.Vector2(...a)),48),m,x,y,z)
}
export const black=mat(0x151718,.46,.17),steel=mat(0x626364,.34,.8),chrome=mat(0xccccbf,.24,.9),ink=mat(0x090b0e,.66),ivory=mat(0xcabda0,.43,.08),paper=mat(0xd9cbb1),rubber=mat(0x111315,.84)
export const wood=scan('wood_table_worn',1,1,0xffe0b0,.88,0,.5)
export const brick=scan('concrete_wall_007',2,1,0xd2d3c7,1,0,.75)
export const leather=scan('fabric_leather_01',1,1,0xb1a899,.8,0,1.38)
export const enamel=scan('green_metal_rust',1,1,0xf5fffe,.78,.23,.65)
export const steelOld=scan('rusty_metal_04',1,1,0xc0bcb7,.78,.65,.45)
const falloff=painted(128,128,c=>{
  const g=c.createRadialGradient(64,64,0,64,64,64)
  for(let [t,a] of [[0,1],[.19,.76],[.45,.32],[.74,.08],[1,0]])g.addColorStop(t,'rgba(255,255,255,'+a+')')
  c.fillStyle=g;c.fillRect(0,0,128,128)
})
export function shadow(p,x,y,z,w,d,a=.82,rx=-PI/2){
  const m=flat(0x030406,{map:falloff,transparent:true,depthWrite:false,opacity:a})
  m.userData.temporary=true
  return card(p,m,x,y,z,w,d,rx)
}
export function halo(p,x,y,z,color,w,h,opacity=.45){
  const o=new T.Sprite(new T.SpriteMaterial({map:falloff,transparent:true,depthWrite:false,color,opacity,blending:T.AdditiveBlending}))
  o.material.userData.temporary=true
  p.add(o);o.position.set(x,y,z);o.scale.set(w,h,1);return o
}
export function label(text,bg='#d8ceb5',fg='#262522',aspect=4){
  return mat(0xffffff,.64,0,{map:painted(512,512/aspect,(c,w,h)=>{
    c.fillStyle=bg;c.fillRect(0,0,w,h);c.fillStyle=fg;c.textAlign='center'
    c.font='bold '+h*.62+'px monospace';c.fillText(text,w/2,h*.72,w*.9)
  })})
}
// Combine stationary meshes in parent space. Moving parts keep separate transforms.
export function batch(root){
  root.updateWorldMatrix(true,true)
  const inv=root.matrixWorld.clone().invert(),sets=new Map()
  root.traverse(o=>{
    if(!o.isMesh||o.material.transparent||Array.isArray(o.material))return
    const key=o.material.uuid+o.castShadow
    if(!sets.has(key))sets.set(key,[])
    sets.get(key).push(o)
  })
  for(const list of sets.values()){
    if(list.length<2)continue
    const geometries=list.map(o=>{
      const g=o.geometry.index?o.geometry.toNonIndexed():o.geometry.clone()
      return g.applyMatrix4(new T.Matrix4().multiplyMatrices(inv,o.matrixWorld))
    })
    const merged=mergeGeometries(geometries)
    if(merged){
      const o=mesh(root,merged,list[0].material);o.castShadow=list[0].castShadow
      list.forEach(x=>x.removeFromParent())
    }
    geometries.forEach(g=>g.dispose())
  }
}
