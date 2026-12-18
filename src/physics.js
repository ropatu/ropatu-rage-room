import * as T from 'three'
import R from '@dimforge/rapier3d-compat'
import {v,mat,flat,box,card,mesh,range,steel,black,ivory,ink,rand,wood,paper,painted,PI,group} from './art.js'
import {targets} from './targets.js'
import {TOOLS} from './game.js'
import {fracture} from './fracture.js'

const glass=mat(0x83acb2,.071,.54,{transparent:true,opacity:.68,side:T.DoubleSide})
const angular=new T.IcosahedronGeometry(1)
angular.userData.shared=true
const sheets=[paper,mat(0xc2a271)]
const ceramic=mat(0x9e3120,.23,.1)
const stone=mat(0x93867a)
const splinter=mat(0xaa7344)
const coatings={metal:[steel,black],concrete:[stone,ink],glass:[glass,glass],plastic:[ivory,ink],ceramic:[ceramic,paper],wood:[wood,splinter],cardboard:[sheets[1],paper],paper:sheets,rubber:[black,ink]}
const damageMaps=Array.from({length:5},(_,index)=>{
 const map=painted(512,512,c=>{
   c.translate(256,256)
   for(let i=0;i<22;i++){
     c.rotate(range(.18,.45));c.strokeStyle='rgba(19,14,10,.67)';c.lineWidth=range(1,4)
     const d=range(70,232)
     c.beginPath();c.moveTo(0,0)
     for(let r=32;r<d;r+=18)c.lineTo(r,range(-12,12))
     c.stroke()
   }
   for(let i=0;i<3;i++){
     c.beginPath()
     for(let j=0;j<67;j++){
       const a=j*2*PI/67,d=(108-i*29)*range(.64,1.35)
       c.lineTo(Math.cos(a)*d,Math.sin(a)*d)
     }
     c.fillStyle=['#a1927d','#564e42','#1b1714'][i];c.fill()
   }
   for(let i=0;i<10000;i++){
     const r=rand()**2*158,a=rand()*2*PI
     c.fillStyle=rand()>.5?'#21191680':'#e6ddc63a'
     c.fillRect(Math.sin(a)*r,Math.cos(a)*r,rand()*5,rand()*4)
   }
 })
 return mat(0xe9dccb,.94,0,{map,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2})
})
const step=1/90
export const ready=R.init()
export function Simulation(scene,sound,room){
 let world,queue,list,dynamic=[],debt=0,marks=[],colliders=new Map(),timer=0,changed=false
 let anchor
 const walls=['Wall','Floor','Ceiling'].map((name,i)=>({id:'shell'+i,name,kind:'concrete',surface:true,aim:v(),hp:1,maxHp:1}))
 function solid(x,y,z,w,h,d){
   const c=R.ColliderDesc.cuboid(w/2,h/2,d/2).setTranslation(x,y,z).setFriction(.72)
   world.createCollider(c)
 }
 function shape(size,mass,scale=.485){
   return R.ColliderDesc.cuboid(...size.map(a=>Math.max(.004,a*scale))).setMass(mass).setFriction(.59)
 }
 function bind(t,a){
   const col=shape(a.size,a.mass).setCollisionGroups(0x00010006).setTranslation(...a.obj.getWorldPosition(v()).toArray())
   col.setRotation(a.obj.getWorldQuaternion(new T.Quaternion()))
   if([...a.size,...a.obj.position.toArray(),...a.obj.quaternion.toArray(),a.mass].some(x=>!Number.isFinite(x)||Math.abs(x)>40))throw Error(t.name+JSON.stringify([a.size,a.obj.position]))
   a.static=world.createCollider(col,anchor)
   colliders.set(a.static.handle,{target:t})
 }
 function unlink(a){
   if(!a.static)return
   colliders.delete(a.static.handle);world.removeCollider(a.static,true);a.static=null
 }
 function cleanup(o,source=false){
   o.removeFromParent()
   o.traverse(m=>{
     if(!source&&!m.isSprite&&m.geometry&&!m.geometry.userData.shared)m.geometry.dispose()
     if(m.material?.userData.temporary){
       if(m.material.userData.ownMap)m.material.map.dispose()
       m.material.dispose()
     }
   })
 }
 function reset(){
   if(world){
     queue.free();world.free()
     for(const t of list)cleanup(t.root,t.custom)
     for(const a of dynamic)if(!a.target)cleanup(a.obj,a.source)
     for(const mark of marks)cleanup(mark)
   }
   world=new R.World({x:0,y:-9.81,z:0});world.timestep=step
   world.maxCcdSubsteps=2
   queue=new R.EventQueue(true);anchor=world.createRigidBody(R.RigidBodyDesc.fixed())
   debt=0;timer=0;dynamic=[];marks=[];colliders.clear()
   list=[...targets(scene),...room.spawn(scene)]
   list[0].support=room.desk
   list[1].obstacle=list[2].obstacle=true
   for(const t of list){
     t.root.updateMatrixWorld()
     t.localAim=t.root.worldToLocal(t.aim.clone())
     for(const part of t.parts)bind(t,part)
     if(t.obstacle){
       const b=new T.Box3().setFromObject(t.root).expandByScalar(.176)
       t.bounds=[b.min.x,b.max.x,b.min.z,b.max.z]
     }
   }
   solid(0,-.155,1.9,8,.31,8);solid(0,3.64,1.9,8,.28,8)
   for(const i of [-1,1]){
     solid(i*3.78,1.75,1.9,.16,3.5,7.3)
     solid(0,1.75,1.9+i*3.565,7.6,3.5,.13)
   }
   changed=false
   world.step(queue)
   return list
 }
 function record(obj,body,mass,source=false,target=null){
   const a={body,obj,mass,source,target,born:timer,speed:v(),until:0}
   dynamic.push(a)
   for(let i=0;i<body.numColliders();i++)colliders.set(body.collider(i).handle,a)
   return a
 }
 function remove(a,keep=false){
   if(!a.body.isValid())return
   for(let i=0;i<a.body.numColliders();i++)colliders.delete(a.body.collider(i).handle)
   world.removeRigidBody(a.body)
   dynamic.splice(dynamic.indexOf(a),1)
   if(!keep)cleanup(a.obj,a.source)
 }
 function dynamicBody(o,damping=.15){
   const desc=R.RigidBodyDesc.dynamic().setTranslation(...o.position.toArray()).setRotation(o.quaternion)
    .setLinearDamping(damping).setAngularDamping(.46).setCcdEnabled(true)
   return world.createRigidBody(desc)
 }
 function drop(t,velocity){
   if(t.motion||!t.hp)return
   const body=dynamicBody(t.root)
   let total=0
   for(const a of t.parts)if(a.static){
     unlink(a)
     const c=shape(a.size,a.mass,.475).setTranslation(...a.obj.position.toArray()).setRotation(a.obj.quaternion)
     c.setActiveEvents(R.ActiveEvents.COLLISION_EVENTS);world.createCollider(c,body);total+=a.mass
   }
   body.setLinvel(velocity,true)
   body.setAngvel(v(range(-.4,.4),range(-.3,.3),range(-.5,.5)),true)
   t.motion=record(t.root,body,total,t.custom,t)
   t.spots.forEach(o=>o.visible=false)
   t.dropTime=timer
   for(const next of list)if(next.support===t.id)drop(next,velocity)
 }
 function launch(obj,size,mass,point,dir,power,mode='loose',source=false,hull=null,inherited=v()){
   scene.attach(obj);delete obj.userData.target
   const sheet=mode==='sheet',small=mass<.09
   const body=dynamicBody(obj,sheet?1.22:small?.29:.125)
   const col=(hull&&R.ColliderDesc.convexHull(hull))||shape(size,mass,.47)
   // Tiny splinters collide with architecture and substantial bodies, but
   // avoid spending the solver budget on every splinter-splinter pair.
   col.setCollisionGroups(small?0x00040003:0x00020007)
   if(sheet||Math.min(...size)>.055)body.enableCcd(false)
   col.setMass(mass).setFriction(sheet?.84:.61).setRestitution(sheet?.06:small?.34:.17)
   col.setActiveEvents(R.ActiveEvents.COLLISION_EVENTS)
   world.createCollider(col,body)
   const offset=obj.position.clone().sub(point)
   const d=offset.length()
   const speed=Math.min(9,power/(1+1.6*d)/Math.sqrt(Math.max(.24,mass)))
   const impulse=dir.clone().multiplyScalar(small?.26:.85)
     .addScaledVector(offset.normalize(),small?.53:.39)
   impulse.x+=range(-.29,.29)
   impulse.y+=range(.16,.66)
   if(small)impulse.z+=range(-.52,.61)
   impulse.multiplyScalar(speed*mass)
   body.setLinvel(inherited,true)
   const arm=point.clone().sub(obj.position).clampLength(0,Math.min(...size)*.32)
   body.applyImpulseAtPoint(impulse,obj.position.clone().add(arm),true)
   const spin=Math.min(10,speed*1.5)
   const omega=v().copy(body.angvel()).clampLength(0,10)
   body.setAngvel(omega.add(v(range(-spin,spin),range(-spin,spin),range(-spin,spin))),true)
   if(sheet)body.setGravityScale(.41,true)
   const a=record(obj,body,mass,source)
   a.sheet=sheet
   return a
 }
 function pane(a,point,dir,power,velocity,crt){
   const o=a.obj,w=crt?.55:a.size[0],h=crt?.4:a.size[1],q=o.getWorldQuaternion(new T.Quaternion())
   const impact=o.worldToLocal(point.clone())
   const cells=fracture(w,h,impact.x,impact.y,crt?26:35,rand)
   for(const cell of cells){
     if(cell.area<.00013)continue
     const shape=new T.Shape(cell.points.map(([x,y])=>new T.Vector2(x,y)))
     const geo=new T.ExtrudeGeometry(shape,{depth:.009,bevelEnabled:false})
     geo.translate(0,0,-.0045)
     const worldPoint=o.localToWorld(v(cell.x,cell.y,crt?.064:.005))
     const chip=mesh(scene,geo,glass,...worldPoint.toArray())
     chip.quaternion.copy(q)
     const hull=new Float32Array(cell.points.flatMap(([x,y])=>[x*.975,y*.975,-.005,x*.975,y*.975,.005]))
     const s=Math.sqrt(cell.area)
     launch(chip,[s,s,.009],cell.area*7,point,dir,power*.6,'glass',false,hull,velocity)
   }
 }
 function chips(kind,count,point,dir,force,normal){
   const options=coatings[kind]||coatings.metal
   for(let j=0;j<count;j++){
     const pos=point.clone().addScaledVector(normal||dir,normal?.063:-.06)
       .add(v(range(-.037,.037),range(-.036,.036),range(-.029,.029)))
     const size=range(.018,.07)
     const m=options[j%2]
     const o=mesh(scene,angular,m,...pos.toArray())
     o.scale.set(size*.55,size*.26,size*(kind==='wood'?1.75:.45))
     launch(o,o.scale.toArray().map(d=>d*1.6),.011,point,normal||dir,force*.48)
   }
 }
 function mark(point,normal,parent,diameter){
   if(!normal)return
   const o=card(scene,damageMaps[marks.length%5],...point.toArray(),diameter,diameter)
   o.position.addScaledVector(normal,.0025)
   o.quaternion.setFromUnitVectors(v(0,0,1),normal);o.rotateZ(rand()*PI)
   parent.attach(o)
   marks.push(o)
   if(marks.length>150)cleanup(marks.shift())
 }

 function destroyPiece(t,a,point,dir,force,velocity){
   const at=a.obj.getWorldPosition(v())
   const mode=a.mode
   const kind=a.kind
   const crt=kind==='screen'
   if(mode==='pane'||crt){
     pane(a,point,dir,force,velocity,crt)
     if(t.name==='Window pane'){
       const frame=list.find(f=>f.id===t.support)
       if(frame?.hp){
         const [w,h]=a.size
         const q=a.obj.getWorldQuaternion(new T.Quaternion())
         for(let i=0;i<4;i++){
           const side=i%2===0,s=i<2?1:-1,len=side?w:h
           const line=new T.Shape()
           line.moveTo(-len*.5,0)
           for(let n=0;n<=20;n++)line.lineTo(len*(n/20-.5),(.014+rand()**4*.115)*s)
           line.lineTo(len*.5,0)
           const edge=new T.ExtrudeGeometry(line,{depth:.006,bevelEnabled:false})
           const mount=frame.root
           const strip=mesh(scene,edge,glass,...a.obj.localToWorld(side?v(0,-s*h*.5,0):v(s*w*.5,0,0)).toArray())
           strip.quaternion.copy(q);if(!side)strip.rotateZ(PI/2)
           mount.attach(strip)
           marks.push(strip)
         }
       }
     }
   }
   else if(mode==='book'||mode==='box'||mode==='sheet'){
     const count=mode==='box'?11:mode==='sheet'?3:6
     for(let i=0;i<count;i++){
       const w=mode==='sheet'?.091:.204
       const o=box(scene,sheets[i%2],at.x+range(-.08,.08),at.y+i*.013,at.z+range(-.05,.05),w,.003,w*1.35)
       o.rotation.set(range(-1,1),range(-2,2),range(-.7,.7))
       launch(o,[w,.005,w*1.35],.011,point,dir,force*.42,'sheet',false,null,velocity)
     }
     if(mode==='box'){
       for(let i=0;i<4;i++){
         const o=box(scene,sheets[1],at.x,at.y+i*.052,at.z,.36,.01,.285)
         launch(o,[.36,.01,.285],.13,point,dir,force*.5,'loose',false,null,velocity)
       }
     }
   }else if(mode==='keyboard'){
     for(let i=0;i<27;i++){
       const o=box(scene,i%4?ivory:black,at.x+range(-.24,.24),at.y+.026,at.z+range(-.08,.08),.022,.017,.023)
       launch(o,[.022,.017,.023],.007,point,dir,force*.46)
     }
     for(const side of [-1,1]){
       const o=box(scene,ivory,at.x+side*.135,at.y,at.z,.263,.034,.17)
       launch(o,[.263,.034,.17],.33,point,dir,force*.5)
     }
   }else if(mode==='cord'||mode==='bulb'||mode==='plastic'||mode==='ceramic'){
     chips(mode==='bulb'?'glass':kind,mode==='ceramic'?17:6,at,dir,force)
   }else{
     launch(a.obj,a.size,a.mass,point,dir,force,'loose',t.custom,null,velocity)
     return
   }
   cleanup(a.obj,t.custom)
 }
 function smash(t,tool,point,dir,normal=null,hitObject=null,energy=0){
   if(!t?.hp)return
   const damage=energy?Math.min(4,Math.max(1,Math.floor(energy/10))):TOOLS[tool].damage
   const force=energy?Math.min(4.3,Math.sqrt(energy)*.57):2.45+damage*1.12
   if(t.debris){
     const a=t.debris
     if(a.body.isValid()){
       const impulse=dir.clone().multiplyScalar(Math.min(34,force*Math.sqrt(a.mass)))
       a.body.applyImpulseAtPoint(impulse,point,true)
       a.born=timer;sound.hit(t.kind,tool,false)
     }
     t.hp=0;return
   }
   if(t.surface){
     sound.hit('concrete',tool,true)
     mark(point,normal,room.shell,.23+damage*.168)
     chips('concrete',6+damage*3,point,dir,force,normal)
     t.hp=0;return
   }
   t.hp=Math.max(0,t.hp-damage)
   t.until=timer+.27
   if(!energy||!t.hp)sound.hit(t.kind,tool,!t.hp)
   if(t.hp){
     t.damage?.(point)
     if(t.custom&&hitObject)mark(point,normal,hitObject.parent,.13+damage*.09)
     t.root.updateMatrixWorld()
     for(const a of t.parts)if(a.static){
       a.static.setTranslation(a.obj.getWorldPosition(v()))
       a.static.setRotation(a.obj.getWorldQuaternion(new T.Quaternion()))
     }
   }
   const carry=v()
   if(t.motion){
     if(t.hp){
       t.motion.body.applyImpulseAtPoint(dir.clone().multiplyScalar(2.4*damage),point,true)
       return
     }
     carry.copy(t.motion.body.linvel()).clampLength(0,6)
     remove(t.motion,true);t.motion=null
   }
   if(t.id==='cabinet'){
     for(let i=0;i<(t.hp?3:8);i++){
       const at=t.root.localToWorld(v(range(-.24,.24),range(1.1,1.69),range(.57,.91)))
       const page=box(scene,sheets[i%2],...at.toArray(),.183,.002,.27)
       page.rotation.set(range(-1,1),range(-2,2),range(-.7,.7))
       launch(page,[.183,.006,.27],.013,point,v(0,.2,.6),force*.56,'sheet')
     }
   }
   for(const a of t.parts){
     if(a.detached||t.hp>a.threshold)continue
     unlink(a);a.detached=true
     destroyPiece(t,a,point,dir,force,carry)
   }
   if(!t.hp){
     t.spots.forEach(o=>o.visible=false)
     if(t.name==='Window frame')t.root.visible=false
     for(const child of list)if(child.hp&&child.support===t.id){
       if((child.name==='Window pane'||child.kind==='paper')&&(!child.minor||child.name==='Pinned note')||child.name==='Desk lamp'||child.name==='Power leads')
         smash(child,'bat',child.aim.clone(),v(0,.2,.8),null,null,12)
       else drop(child,v(range(-.29,.29),range(.02,.36),range(.01,.41)))
     }
   }
   if(t.kind!=='paper'&&t.kind!=='glass'||t.id==='monitor')chips(t.kind,t.hp?4:7,point,dir,force,normal)
   changed=true
 }
 function advance(dt){
   debt+=Math.min(.12,dt)
   while(debt>=step){
     const contacts=[]
     world.step(queue);debt-=step;timer+=step
     queue.drainCollisionEvents((h1,h2,started)=>{
       if(!started)return
       const a=colliders.get(h1),b=colliders.get(h2)
       if(a?.body)contacts.push([a,b])
       if(b?.body)contacts.push([b,a])
     })
     for(const [a,b] of contacts){
       if(!a.body.isValid()||timer-a.born<.068)continue
       const dv=a.speed.clone().sub(a.body.linvel()).length()
       const hit=.5*a.mass*dv*dv
       if(dv>1.3)sound.contact(a.mass,dv)
       const t=b?.target
       if(t?.hp&&timer>(t.until||0)&&hit>(t.kind==='glass'||t.kind==='ceramic'?2.3:t.minor?4:13)){
         const pos=v().copy(a.body.translation())
         smash(t,'bat',pos,a.speed.clone().normalize(),null,null,hit)
       }
       if(a.target?.hp&&hit>Math.min(6,a.mass*2.7)&&timer-a.born>.22&&timer>(a.target.until||0)){
         smash(a.target,'bat',v().copy(a.body.worldCom()),a.speed.clone().normalize(),null,null,hit)
       }
     }
     for(const a of dynamic){
       if(a.body.isSleeping())continue
       if(!a.quiet&&timer-a.born>.62&&a.speed.lengthSq()<2.25){a.body.enableCcd(false);a.quiet=true}
       a.speed.copy(a.body.linvel())
       if(a.sheet&&a.speed.y<-.2){
         const n=v(0,1,0).applyQuaternion(a.body.rotation())
         const drag=n.multiplyScalar(-a.speed.dot(n)*Math.min(.12,step*a.speed.length()*2.8)*a.mass)
         a.body.applyImpulse(drag,false)
       }
     }
   }
   for(const a of dynamic){
     const {body,obj,target}=a
     obj.position.copy(body.translation());obj.quaternion.copy(body.rotation())
     if(target)target.aim.copy(target.localAim).applyQuaternion(obj.quaternion).add(obj.position)
   }
   if(dynamic.length>220){
     for(const a of [...dynamic]){
       if(dynamic.length<=190)break
       if(!a.target&&a.mass<.36&&timer-a.born>.45)remove(a)
     }
   }
   for(const a of [...dynamic]){
     if(a.obj.position.y<-.8){
       if(a.target)smash(a.target,'sledge',a.target.aim.clone(),v(0,1,0),null,null,90)
       else remove(a)
     }
   }
   const refresh=changed;changed=false
   return refresh
 }
 function pick(ray){
   const hits=ray.intersectObjects([room.shell,...list.filter(t=>t.hp).map(t=>t.root),...dynamic.filter(a=>!a.target&&a.mass>.029).map(a=>a.obj)],true)
   for(const hit of hits){
     const m=hit.object
     if(!m.isMesh||m.material.userData.temporary||m.material.transparent&&m.material.opacity<.1)continue
     let o=m,prop
     while(o&&o!==scene){
       if(o.userData.target)prop=list.find(t=>t.id===o.userData.target)
       if(o.parent===scene)break
       o=o.parent
     }
     const normal=hit.face.normal.clone().applyNormalMatrix(new T.Matrix3().getNormalMatrix(m.matrixWorld))
     if(normal.dot(ray.ray.direction)>0)normal.negate()
     if(!prop){
       const a=dynamic.find(a=>a.obj===o&&!a.target)
       if(a)prop={id:'scrap',debris:a,name:'Debris',kind:'metal',hp:1,maxHp:1,aim:hit.point.clone()}
       else if(o===room.shell){
         const index=m.userData.surface==='Floor'?1:m.userData.surface==='Ceiling'?2:0
         prop={...walls[index],normal,aim:hit.point.clone()}
       }
     }
     if(prop?.hp)return {t:prop,point:hit.point,normal,object:m}
   }
 }
 return {reset,advance,smash,pick,active:()=>dynamic.some(a=>!a.body.isSleeping())}
}
