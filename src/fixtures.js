import * as T from 'three'
import {v,group,batch} from './art.js'

// Keep the authored room as a reusable set of rigid pieces, including the
// local axes for thin panes, inclined slats and furniture facing a side wall.
export function fixtures(stage){
 const templates=[]
 function add(name,kind,hp,opts={}){
   const target={id:'prop'+templates.length,name,kind,hp,maxHp:hp,parts:[],spots:[],...opts}
   templates.push(target)
   target.piece=(object,mass,mode='loose',size=null,threshold=0)=>{
     object.updateWorldMatrix(true,true)
     const frame=new T.Group()
     frame.position.copy(object.getWorldPosition(v()))
     frame.quaternion.copy(object.getWorldQuaternion(new T.Quaternion()))
     frame.attach(object)
     frame.updateMatrixWorld()
     const bounds=new T.Box3()
     const inv=frame.matrixWorld.clone().invert()
     frame.traverse(m=>{
       if(!m.isMesh||m.material.userData.temporary)return
       if(!m.geometry.boundingBox)m.geometry.computeBoundingBox()
       bounds.union(m.geometry.boundingBox.clone().applyMatrix4(new T.Matrix4().multiplyMatrices(inv,m.matrixWorld)))
     })
     const middle=bounds.getCenter(v())
     frame.position.add(middle.clone().applyQuaternion(frame.quaternion))
     object.position.sub(middle)
     if(object.isGroup)batch(frame)
     frame.updateMatrixWorld()
     target.parts.push({obj:frame,size:size||bounds.getSize(v()).toArray().map(n=>Math.max(.009,n)),mass,kind,mode,threshold})
     return target
   }
   return target
 }
 function spawn(scene){
   return templates.map(def=>{
     const root=group(scene),bounds=new T.Box3()
     const parts=def.parts.map(a=>{
       const obj=a.obj.clone()
       root.add(obj)
       obj.userData.target=def.id
       obj.traverse(m=>{if(m.isMesh&&m.material.userData.temporary)m.material=m.material.clone()})
       bounds.expandByObject(obj)
       return {...a,obj}
     })
     const aim=def.aim?.clone()||bounds.getCenter(v())
     for(const light of def.spots){
       light.visible=true
       light.intensity=light.userData.initial??light.intensity
       light.userData.initial=light.intensity
     }
     return {...def,root,parts,aim,custom:true}
   })
 }
 return {add,spawn,templates}
}
