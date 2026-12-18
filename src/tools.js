import * as T from 'three'
import {PI,mat,group,box,cyl,lathe,wire,painted,tex,range,rand,steel,steelOld,black,chrome,leather,ink} from './art.js'

function ash(){
 const map=painted(768,2048,(c,w,h)=>{
   c.fillStyle='#b67d49';c.fillRect(0,0,w,h)
   for(let i=0;i<10500;i++){
    c.strokeStyle=rand()<.46?'rgba(255,211,145,.15)':'rgba(48,18,5,.18)'
    c.lineWidth=range(.4,2.8)
    let x=rand()*w,y=rand()*(h+480)-240
    c.beginPath();c.moveTo(x,y);c.bezierCurveTo(x+5,y+67,x-7,y+213,x+3,y+range(225,449));c.stroke()
   }
   c.fillStyle='#2a1913'
   for(let y of [366,395,427])c.fillRect(0,y,w,y===395?20:9)
   for(let x of [186,570]){
    c.save();c.translate(x,628);c.rotate(-PI*.5);c.font='bold 68px Arial';c.textAlign='center'
    c.fillText('ROPATU',0,0);c.lineWidth=5;c.strokeStyle=c.fillStyle;c.beginPath();c.ellipse(0,-22,174,58,0,0,2*PI);c.stroke();c.restore()
   }
   for(let i=0;i<4600;i++){
     c.fillStyle=rand()>.5?'#2117147d':'#ffe0a38c'
     c.fillRect(rand()*w,rand()*h,rand()*6,rand()**5*32)
   }
 })
 return mat(0xffeddd,.43,.035,{map,normalMap:tex('wood_table_worn_nor_gl_1k.jpg',1,1,false),normalScale:new T.Vector2(.5,.5)})
}
export function tools(camera){
 const pivot=group(camera)
 const bat=group(pivot),crowbar=group(pivot),sledge=group(pivot)
 const timber=ash()
 const profile=[[0,0],[.021,0],[.024,.005],[.024,.011],[.015,.021],[.014,.04],[.0145,.315],[.016,.38],[.022,.485],[.0315,.62],[.037,.735],[.038,.863],[.0375,.888],[.036,.896],[.031,.901],[.023,.903],[0,.903]]
 const barrel=lathe(bat,timber,profile)
 // Keep grain and ink evenly scaled through the changing radius.
 const uv=barrel.geometry.attributes.uv
 for(let i=0;i<uv.count;i++)uv.setY(i,profile[i%profile.length][1]/.903)
 for(let i=0;i<23;i++)cyl(bat,leather,0,.031+i*.012,0,.0164,.014,.016).rotation.z=.104
 const paint=mat(0xb12b1f,.35,.53,{normalMap:tex('rusty_metal_04_nor_gl_1k.jpg',1,1,false)})
 wire(crowbar,paint,[[0,0,0],[0,.54,0],[0,.678,0],[-.029,.726,0],[-.086,.723,0],[-.12,.679,0]],.0195)
 for(let i of [-1,1])box(crowbar,steel,-.124+i*.003,.65,i*.011,.023,.084,.018,.005).rotation.z=-.3
 box(sledge,timber,0,.385,0,.05,.77,.034,.013)
 box(sledge,steelOld,0,.717,0,.256,.114,.102,.015)
 for(let i of [-1,1]){
  box(sledge,steel,i*.137,.717,0,.066,.118,.114,.016)
  box(sledge,chrome,i*.168,.717,0,.009,.099,.098,.004)
 }
 box(sledge,ink,0,.574,0,.064,.151,.053,.014)
 box(sledge,mat(0xd89227,.51),0,.615,0,.065,.03,.054,.006)
 const set={bat,crowbar,sledge}
 let current='bat',swap=0
 function select(id){
   for(const [key,o] of Object.entries(set))o.visible=id===key
   current=id;swap=.21
 }
 select(current)
 function pose(dt,time,power,reduce){
   swap=Math.max(0,swap-dt)
   const bat=current==='bat',ratio=Math.min(1,camera.aspect/1.62)
   const sway=reduce?0:Math.sin(time*1.45)*.004
   const phase=power===null?0:power
   const wind=Math.sin(Math.min(phase*3,1)*PI)
   const strike=Math.sin(Math.max(0,(phase-.225)/.775)**.62*PI)
   const narrow=camera.aspect<1
   const extra=current==='sledge'?.048:0
   const side=narrow?.158*camera.aspect:(.264+extra+sway)*ratio
   pivot.scale.setScalar(narrow?.61:1)
   pivot.position.set(side+.057*wind-.235*strike,-(narrow?.529:bat?.553:.494)+sway-swap*1.42-.066*strike,-(narrow?.835:.615)-.162*strike)
   pivot.rotation.set(-.398+.361*wind-.43*strike,-.31,-(narrow?.31*camera.aspect:.419*ratio)-.18*wind+.79*strike,'ZXY')
 }
 return {select,pose}
}
