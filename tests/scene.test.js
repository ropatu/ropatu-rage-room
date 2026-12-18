import test from 'node:test'
import assert from 'node:assert/strict'
import * as THREE from 'three'
import {fracture} from '../src/fracture.js'

// This simulation suite runs the real geometry, transforms and Rapier WASM
// without a GPU. Chrome covers the materials and the interactive controls.

const ctx=new Proxy({},{get:()=>()=>ctx})
globalThis.document={createElement:()=>({getContext:()=>ctx})}
THREE.TextureLoader.prototype.load=()=>new THREE.Texture()
const {room}=await import('../src/room.js')
const {Simulation,ready}=await import('../src/physics.js')
await ready
const scene=new THREE.Scene()
const stage=room(scene)
const sim=Simulation(scene,{hit(){},contact(){}},stage)
const hit=t=>sim.smash(t,'sledge',t.aim.clone(),new THREE.Vector3(.18,-.18,-.9))
const step=n=>{for(let i=0;i<n;i++)sim.advance(1/30)}

test('fracture conserves the area of each pane at centre, edge and corner strikes',()=>{
 for(const [x,y] of [[0,0],[.36,0],[-.36,-.72]]){
   const shards=fracture(.72,1.44,x,y,32,()=>.31)
   assert.equal(shards.length,32)
   assert.ok(Math.abs(shards.reduce((s,a)=>s+a.area,0)-.72*1.44)<1e-7)
 }
})
test('collapsing furniture releases supported objects and falling bodies change height',()=>{
 const list=sim.reset(),find=name=>list.find(t=>t.name===name)
 hit(find('Office desk'))
 assert.ok(find('CRT monitor').motion)
 assert.equal(find('Desk lamp').hp,0)
 const y=find('CRT monitor').aim.y
 step(42)
 assert.ok(!find('CRT monitor').hp||find('CRT monitor').aim.y<y-.025)
 hit(find('Shelving'))
 assert.ok(list.some(t=>t.name==='Files'&&(t.motion||!t.hp)))
 step(22)
})
test('broken fixtures extinguish lights, resetting brings them and their colliders back',()=>{
 const list=sim.reset(),lamp=list.find(t=>t.name==='Desk lamp')
 assert.ok(lamp.spots.every(o=>o.visible))
 hit(lamp)
 assert.ok(lamp.spots.every(o=>!o.visible))
 hit(list.find(t=>t.name==='Window pane'))
 step(6)
 const next=sim.reset()
 assert.ok(next.find(t=>t.name==='Desk lamp').spots.every(o=>o.visible))
 assert.ok(next.every(t=>t.hp===t.maxHp&&t.parts.every(p=>p.static.isValid())))
})
test('every piece can be struck, resulting transforms stay finite, replay restores the scene',()=>{
 const list=sim.reset()
 console.log('Targets',list.length,'parts',list.reduce((a,t)=>a+t.parts.length,0))
 assert.ok(list.length>140)
 for(const t of list){
   for(let i=0;i<3&&t.hp;i++)hit(t)
   assert.equal(t.hp,0,t.name)
   step(2)
 }
 step(24)
 scene.traverse(o=>{assert.ok(o.position.toArray().every(Number.isFinite));assert.ok(o.quaternion.toArray().every(Number.isFinite))})
 const restored=sim.reset()
 assert.equal(restored.length,list.length)
 assert.ok(restored.every(t=>t.hp>0))
})
