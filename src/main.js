import './ui.css'
import {bake,illuminate,puddles} from './lighting.js'
import {film} from './film.js'
import * as T from 'three'
import {HDRLoader} from 'three/addons/loaders/HDRLoader.js'
import {v,manager,range} from './art.js'
import {room} from './room.js'
import {ready,Simulation} from './physics.js'
import {tools} from './tools.js'
import {Audio} from './sound.js'

const $=id=>document.getElementById(id), canvas=$('game')
const reduce=matchMedia('(prefers-reduced-motion:reduce)').matches
const scene=new T.Scene(),camera=new T.PerspectiveCamera(52,1,.029,42)
const weaponScene=new T.Scene(),weaponCam=new T.PerspectiveCamera(52,1,.02,4)
const renderer=new T.WebGLRenderer({canvas,antialias:true,powerPreference:'high-performance'})
renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.09
renderer.shadowMap.enabled=true;renderer.shadowMap.autoUpdate=false;renderer.shadowMap.type=T.PCFSoftShadowMap
renderer.autoClear=false
scene.background=new T.Color(0x273244)
scene.fog=new T.FogExp2(0x37404a,.042)
let yaw=0,pitch=0,turn=null,shake=0
function resize(){
 const ratio=innerWidth/innerHeight
 camera.aspect=weaponCam.aspect=ratio
 camera.fov=ratio<1?Math.min(86,52/ratio**.76):52
 for(const c of [camera,weaponCam])c.updateProjectionMatrix()
 renderer.setPixelRatio(Math.min(devicePixelRatio,2,Math.sqrt(3200000/(innerWidth*innerHeight))))
 renderer.setSize(innerWidth,innerHeight,false)
}
resize();window.addEventListener('resize',resize)

const audio=Audio()
const assets=new Promise(resolve=>manager.onLoad=resolve)
manager.onProgress=(_,n,total)=>document.querySelector('progress').value=n/total
manager.onError=url=>console.error('Missing texture',url)
const env=new HDRLoader(manager).load('/maps/office.hdr')
env.mapping=T.EquirectangularReflectionMapping
scene.environment=weaponScene.environment=env
scene.environmentIntensity=.29;weaponScene.environmentIntensity=.49
weaponScene.add(weaponCam,new T.HemisphereLight(0xfff3dd,0x555a63,1.03))
const key=new T.DirectionalLight(0xffd399,2.27),rim=new T.DirectionalLight(0x84d3ff,3)
key.position.set(-1,1,.3);rim.position.set(-1,.56,-1.3);weaponScene.add(key,rim)
const stage=room(scene)
let day=true
const draw=film(renderer,camera,stage.sun)
const wet=puddles(scene)
bake(stage,day)
const hand=tools(weaponCam),ray=new T.Raycaster()
const position=v(),velocity=v(),keys=new Set()
let list,sim,selected,score,tool='bat',swing=null,noticeTime=0,elapsed=0
const guide=$('guide')
function update(){
 $('remaining').textContent=list.filter(t=>t.hp).length+' left'
 $('counter').textContent=String(score).padStart(3,'0')
 $('targetName').textContent=selected?.name??'Room cleared'
 $('hp').replaceChildren()
 for(let i=0;i<(selected?.maxHp??0);i++){
   let bar=document.createElement('i')
   if(i<selected.hp)bar.className='on'
   $('hp').append(bar)
 }
 $('hp').setAttribute('aria-label',selected?selected.hp+' of '+selected.maxHp+' durability':'No targets left')
 $('smash').querySelector('b').textContent=selected?'Smash':'Replay'
}
function notice(text,duration=1.2){$('notice').textContent=text;noticeTime=duration}
function choose(t,focus=true){
 selected=t
 if(focus&&t){
   const d=t.aim.clone().sub(position)
   const to=Math.atan2(-d.x,-d.z)
   turn={y:yaw+Math.atan2(Math.sin(to-yaw),Math.cos(to-yaw)),p:Math.atan2(d.y,Math.hypot(d.x,d.z))}
 }
 update()
}
function cycle(dir){
 const sorted=[...list.filter(t=>!t.minor),...list.filter(t=>t.minor)]
 const index=sorted.indexOf(selected)
 for(let i=1;i<=list.length;i++){
   const t=sorted[(index+dir*i+list.length)%list.length]
   if(t.hp>0){choose(t);return}
 }
 choose(null);notice('Room cleared',2.4)
}
function reset(){
 quietTime=0;wasActive=true;$('smash').removeAttribute('aria-busy');list=sim.reset();illuminate(scene);score=0;swing=null;turn=null;shake=0
 position.set(.41,1.491,innerWidth/innerHeight<.85?4.35:3.36)
 yaw=Math.atan2(position.x,position.z-.202);pitch=Math.atan2(1.21-position.y,position.z-.202)
 keys.clear();velocity.set(0,0,0)
 choose(list[0],false);notice('',0)
}
function equip(id){
 if(swing)return
 quietTime=0
 tool=id;hand.select(id)
 document.querySelectorAll('[data-tool]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.tool===id)))
}
function pick(x,y){
 ray.setFromCamera(new T.Vector2(x/innerWidth*2-1,1-y/innerHeight*2),camera)
 return sim.pick(ray)
}
function attack(hit){
 if(swing||guide.open)return
 if(!selected&&!hit){reset();return}
 audio.start()
 if(hit)choose(hit.t,false)
 const dir=selected.aim.clone().sub(position).normalize()
 ray.camera=camera;ray.set(position,dir)
 const center=selected.root&&ray.intersectObject(selected.root,true).find(a=>a.object.isMesh&&!a.object.material.transparent)
 const point=hit?.point||center?.point||selected.aim.clone()
 if(!hit)choose(selected)
 else if(!reduce){const d=point.clone().sub(position);const angle=Math.atan2(-d.x,-d.z);turn={y:yaw+Math.atan2(Math.sin(angle-yaw),Math.cos(angle-yaw)),p:Math.atan2(d.y,Math.hypot(d.x,d.z))}}
 swing={normal:hit?.normal||selected.normal||(center&&center.face.normal.clone().applyNormalMatrix(new T.Matrix3().getNormalMatrix(center.object.matrixWorld))),object:hit?.object||center?.object,time:0,duration:{bat:.41,crowbar:.5,sledge:.66}[tool],target:selected,point,dir:point.clone().sub(position).normalize()}
 $('smash').setAttribute('aria-busy','true');audio.swing()
}
function impact(){
 const {target,point,dir}=swing
 if(!target.hp)return
 sim.smash(target,tool,point,dir,swing.normal,swing.object);score++
 shake=reduce?0:tool==='sledge'?.048:.028
 if(!reduce){
  $('flash').animate([{opacity:.56},{opacity:0}],170)
  const pos=point.clone().project(camera)
  $('impact').style.left=(pos.x+1)*50+'%';$('impact').style.top=(1-pos.y)*50+'%'
  $('impact').animate([{opacity:.95},{opacity:0}],205)
 }
 if(!target.hp){
   if(!target.surface&&!target.debris)notice(target.name+' destroyed',.71)
   if(selected===target){const next=pick(innerWidth/2,innerHeight/2);if(next&&!next.t.surface&&!next.t.debris&&next.t.hp)choose(next.t,false);else cycle(1);turn=null}
 }
 update()
}
function controls(){
 let drag=null
 canvas.onpointerdown=e=>{
   if(e.button!==0)return
   audio.start();canvas.setPointerCapture(e.pointerId)
   drag={x:e.clientX,y:e.clientY,id:e.pointerId,yaw,pitch,moved:false}
 }
 canvas.onpointermove=e=>{
   if(drag?.id!==e.pointerId)return
   const x=e.clientX-drag.x,y=e.clientY-drag.y
   if(Math.hypot(x,y)>5)drag.moved=true
   if(!drag.moved)return
   quietTime=0;turn=null;yaw=drag.yaw+x*2.3/innerHeight
   pitch=T.MathUtils.clamp(drag.pitch+y*2/innerHeight,-1.25,1.14)
   const hit=pick(innerWidth/2,innerHeight/2)
   if(hit&&hit.t!==selected)choose(hit.t,false)
 }
 canvas.onpointerup=e=>{
   if(drag?.id!==e.pointerId)return
   if(!drag.moved){
    let hit=pick(e.clientX,e.clientY)
    if(hit)attack(hit)
    else if(!selected)reset()
    else notice('Aim inside the room')
   }
   drag=null
 }
 canvas.onpointercancel=()=>drag=null
 for(const b of document.querySelectorAll('[data-tool]'))b.onclick=()=>equip(b.dataset.tool)
 $('smash').onclick=()=>attack()
 $('prev').onclick=()=>cycle(-1);$('next').onclick=()=>cycle(1)
 $('reset').onclick=()=>{reset();notice('Room reset')}
 $('sound').onclick=()=>$('sound').setAttribute('aria-pressed',String(audio.toggle()))
 $('time').onclick=()=>{
   day=!day;stage.setTime(day);bake(stage,day);quietTime=0;wasActive=true
   $('time').setAttribute('aria-pressed',String(day))
   $('roomName').textContent=day?'GOLDEN HOUR':'MIDNIGHT OFFICE'
   notice(day?'Golden hour':'Midnight',.75)
 }
 $('help').onclick=()=>{keys.clear();guide.showModal()}
 $('close').onclick=()=>guide.close()
 $('full').onclick=async()=>{
   try{if(document.fullscreenElement)await document.exitFullscreen();else await document.documentElement.requestFullscreen()}
   catch{notice('Fullscreen unavailable')}
 }
 window.addEventListener('keydown',e=>{
   if(guide.open||e.metaKey||e.altKey||e.ctrlKey)return
   let k=e.key.toLowerCase()
   if(['w','a','s','d'].includes(k)){keys.add(k);return}
   if(k===' '||k==='enter'){
     if(e.target.closest('button:focus-visible')&&e.key==='Enter')return
     e.preventDefault();if(!e.repeat)attack();return
   }
   if(e.repeat)return
   if(['1','2','3'].includes(k))equip(['bat','crowbar','sledge'][Number(k)-1])
   const id={arrowleft:'prev',arrowright:'next',r:'reset',g:'time',m:'sound',h:'help',f:'full','?':'help'}[k]
   if(id){e.preventDefault();$(id).click()}
 })
 window.addEventListener('keyup',e=>keys.delete(e.key.toLowerCase()))
 window.onblur=()=>{keys.clear();drag=null}
}
function move(dt){
 if(turn){
   const alpha=reduce?1:1-Math.exp(-dt*(swing?24:11))
   yaw+=(turn.y-yaw)*alpha;pitch+=(turn.p-pitch)*alpha
   if(Math.abs(turn.y-yaw)+Math.abs(turn.p-pitch)<.001)turn=null
 }
 const direction=v(Number(keys.has('d'))-Number(keys.has('a')),0,Number(keys.has('s'))-Number(keys.has('w')))
 direction.normalize().multiplyScalar(2.28).applyAxisAngle(v(0,1,0),yaw)
 velocity.lerp(direction,1-Math.exp(-dt*11))
 const blocks=list.filter(t=>t.hp&&t.bounds&&!t.motion).map(t=>t.bounds)
 const free=(x,z)=>!blocks.some(([l,r,b,f])=>x>l&&x<r&&z>b&&z<f)
 let x=T.MathUtils.clamp(position.x+velocity.x*dt,-3.35,3.35),z=T.MathUtils.clamp(position.z+velocity.z*dt,-1.05,5.04)
 if(free(x,position.z))position.x=x
 if(free(position.x,z))position.z=z
 const bob=reduce?0:Math.sin(elapsed*10)*velocity.length()*.008
 camera.position.copy(position);camera.position.y+=bob
 camera.rotation.set(pitch+range(-shake,shake),yaw+range(-shake,shake),shake*.54,'YXZ')
 camera.updateMatrixWorld()
 shake*=Math.exp(-dt*15)
}
let last=0,wasActive=true,quietTime=0,lastRender=0
function frame(now){
 const dt=Math.min(.15,(now-last)/1000||.016)
 last=now
 if(!guide.open){
   elapsed+=dt
   if(noticeTime>0&&(noticeTime-=dt)<=0)$('notice').textContent=''
   move(dt)
   if(swing){
    swing.time+=dt
    if(!swing.hit&&swing.time>=swing.duration*.47){swing.hit=true;impact()}
    if(swing.time>=swing.duration){swing=null;$('smash').removeAttribute('aria-busy')}
   }
   const active=sim.active()
   if(active||wasActive){
     if(sim.advance(dt)){
       if(!selected?.hp&&selected){cycle(1);turn=null}
       illuminate(scene);update()
     }
   }
   renderer.shadowMap.needsUpdate=active||wasActive||swing!==null||score===0&&quietTime===0
   wasActive=active
   if(active||swing||turn||keys.size||velocity.lengthSq()>.00001||shake>.0001)quietTime=0
   else quietTime+=dt
   hand.pose(dt,elapsed,swing&&!reduce?swing.time/swing.duration:null,reduce)
   if(quietTime<.4||now-lastRender>=1000/24){
     draw(scene)
     renderer.clearDepth();renderer.render(weaponScene,weaponCam)
     lastRender=now
   }
 }
 requestAnimationFrame(frame)
}
Promise.all([ready,assets]).then(()=>{
 sim=Simulation(scene,audio,stage);reset();controls()
 hand.pose(1,0,null,true);frame(performance.now());$('loading').remove()
}).catch(err=>{console.error(err);$('loading').textContent='Unable to load the room. Reload to try again.'})
