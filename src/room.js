import {fixtures} from './fixtures.js'
import {v} from './art.js'
import * as T from 'three'
import {PI,rand,range,tex,scan,flat,mat,mesh,painted,group,box,card,cyl,rod,wire,lathe,shadow,halo,label,batch,black,steel,steelOld,chrome,rubber,ivory,ink,paper,wood,brick,enamel} from './art.js'

const kraft=painted(512,512,(c,w,h)=>{
  c.fillStyle='#b1875b';c.fillRect(0,0,w,h)
  for(let i=0;i<85000;i++){
    c.fillStyle=rand()<.5?'#f2cc9c40':'#412a1740';c.fillRect(rand()*512,rand()*512,range(.4,3.6),rand()*2)
  }
  for(let j=0;j<510;j+=6){c.fillStyle='#3a25100a';c.fillRect(j,0,1,512)}
  const edge=c.createLinearGradient(0,0,w,0)
  for(let t of [0,.01,.035,.96,.99,1])edge.addColorStop(t,t===0||t===1?'#21110372':t===.01||t===.99?'#e8ac6447':'#65300800')
  c.fillStyle=edge;c.fillRect(0,0,w,h)
})
const manila=mat(0xffffff,.78,0,{map:kraft}), tape=mat(0xab7743,.35),walnut=mat(0x422916)
const pages=Array.from({length:5},(_,j)=>mat(0xffffff,.8,0,{map:painted(256,344,(c,w,h)=>{
  c.fillStyle=['#dbd8ce','#afa998','#ded7c3','#dae0de','#d8c494'][j];c.fillRect(0,0,w,h)
  c.fillStyle='#383838';c.font='bold 19px Arial';c.fillText(['REVENUE','Statement','Q3  /  REPORT','INVOICE','MEMO'][j],22,39)
  c.fillRect(22,54,210,3)
  for(let i=0;i<31;i++){
    if(i%8===0)continue
    for(let x=22;x<205;x+=42)c.fillRect(x,62+i*8,range(12,39),1.6)
  }
  if(j%2===0){c.strokeStyle='#962619';c.lineWidth=3;c.translate(94,176);c.rotate(-.31);c.strokeRect(0,0,118,36);c.fillStyle=c.strokeStyle;c.fillText('OVERDUE',8,25)}
})}))
const fragile=label('↑ ↑','#b48a5d','#302118',1.5)
const dustyMetal=scan('green_metal_rust',1,1,0xd3d6bc,.77,.45,.58)
const boards=scan('stained_pine',1,1,0xd7c9b4,.78,0,.45)
const masonry=scan('painted_worn_brick',1.35,1,0xc1c1bf,.86,0,.94)
const fileColors=[0x333936,0x692620,0x4c5559,0x3c454d,0x775848].map(c=>mat(c,.69,0,{roughnessMap:tex('dirty_concrete_rough_1k.jpg',1,1,false)}))
const glass=mat(0x9aaeb4,.19,.38,{transparent:true,opacity:.145,depthWrite:false,side:T.DoubleSide,roughnessMap:tex('dirty_concrete_rough_1k.jpg',1,1,false)})
const paneDirt=painted(768,1536,(c,w,h)=>{
  for(let i=0;i<64000;i++){
    let x=rand()*w,y=rand()*h
    const a=Math.max(.05,.75-Math.min(x,w-x,y,h-y)*.008)
    c.fillStyle='rgba(223,220,197,'+a*rand()+')'
    c.fillRect(x,y,rand()*4,rand()**8*78+1)
  }
})
const rain=flat(0xf3e6d2,{map:paneDirt,transparent:true,depthWrite:false,opacity:.62,side:T.DoubleSide})
const nameplates=['TAX  /  2004','PAYROLL','PERSONNEL','Q4   •   98','BUDGET','ACCOUNTS'].map(t=>label(t,'#ccc5ad','#454135',5))
function archive(add,p,x,y,z,r,support){
 const g=group(p,x,y,z,r)
 box(g,manila,0,.161,0,.51,.32,.38,.005)
 box(g,tape,0,.164,0,.075,.322,.382)
 box(g,walnut,0,.325,0,.002,.002,.38)
 card(g,label('ARCHIVE   '+Math.floor(range(11,90))),-.106,.161,.192,.173,.05)
 card(g,fragile,.166,.076,.192,.106,.067)
 return add('Archive box','cardboard',2,{support:support?.id}).piece(g,1.65,'box')
}
function files(add,p,x,y,z,n,support){
 for(let i=0;i<n;){
   const g=group(p,x+i*.081,y,z)
   const count=Math.min(n-i,1+Math.floor(rand()*3))
   for(let j=0;j<count;j++,i++){
     const a=group(g,j*.081,0,range(-.019,.019),range(-.025,.025))
     const m=fileColors[Math.floor(rand()*5)],h=range(.294,.34)
     box(a,m,0,h/2,0,.075,h,.247,.003)
     box(a,paper,0,h+.0003,-.009,.062,.001,.205)
     box(a,paper,0,.208,.126,.048,.132,.003)
     card(a,nameplates[i%6],0,.212,.128,.113,.036).rotation.z=PI/2
     for(let k=0;k<2;k++)box(a,ink,0,.264+k*.007,.128,.041,.003,.002)
     cyl(a,chrome,0,.064,.126,.013,.003).rotation.x=PI/2
     cyl(a,rubber,0,.064,.129,.009,.003).rotation.x=PI/2
   }
   add('Files','paper',1,{support:support.id,minor:true}).piece(g,count*.68,'book')
 }
}
function shelf(add,p,x,z,rot){
 const g=group(p,x,0,z,rot)
 const t=add('Shelving','metal',3,{obstacle:true})
 for(let i of [-.67,.67])for(let j of [-.215,.215]){
   const upright=group(g,i,1.14,j)
   box(upright,steelOld,0,0,0,.044,2.28,.041,.003)
   for(let k=0;k<19;k++)box(upright,ink,0,-1.033+k*.116,.021,.015,.034,.002)
   t.piece(upright,3)
 }
 for(let k=0;k<5;k++){
   const h=.1+k*.53
   const plank=group(g,0,h,0)
   box(plank,dustyMetal,0,0,0,1.38,.042,.48,.004)
   box(plank,steel,0,-.018,.234,1.39,.01,.014)
   t.piece(plank,3.25)
   if(k%2===0)archive(add,g,-.325,h+.023,0,range(-.1,.1),t)
   else files(add,g,-.59,h+.023,0,k===3?7:11,t)
   if(k===0||k===3)archive(add,g,.35,h+.023,0,.04,t)
   else if(k!==4)files(add,g,.06,h+.023,0,6,t)
 }
}
function windows(add,p,x,z,w,ry){
 const g=group(p,x,0,z,ry)
 box(g,masonry,0,.41,0,w,.82,.14)
 box(g,brick,0,3.29,0,w,.42,.14)
 const frame=add('Window frame','metal',3)
 frame.piece(box(g,steelOld,0,.81,.08,w+.08,.08,.32),6)
 for(let i=0;i<=4;i++){
   const mullion=group(g,w*(i/4-.5),1.95,0)
   box(mullion,black,0,0,0,.054,2.26,.14)
   box(mullion,steelOld,0,0,.073,.029,2.26,.01)
   frame.piece(mullion,2.7)
 }
 for(let h of [.86,2.5,3.07])frame.piece(box(g,black,0,h,0,w,.046,.14),2.2)
 for(let i=0;i<4;i++)for(const [height,y] of [[1.586,1.68],[.52,2.785]]){
   const a=group(g,w*((i+.5)/4-.5),y,0)
   const width=w/4-.054
   card(a,glass,0,0,0,width,height)
   card(a,rain,0,0,.003,width,height)
   add('Window pane','glass',1,{support:frame.id}).piece(a,width*height*7,'pane',[width,height,.009])
 }
 const blinds=add('Blinds','metal',2,{support:frame.id})
 const slat=mat(0x4c514e,.42,.61)
 for(let i=0;i<27;i++){
   if(i>9&&i<23)continue
   const b=box(g,slat,0,3.04-i*.081,.114,w,.012,.09)
   b.rotation.x=.34+Math.sin(i)*.09;b.rotation.z=.005*Math.sin(i*2)+(i===9?.04:0)
   blinds.piece(b,.22)
 }
 for(let a of [-.43,-.13,.13,.43])blinds.piece(rod(g,rubber,[w*a,3,.15],[w*a,1,.155],.003),.022,'cord')
}
function pinboard(add,p,x,y,z){
 const g=group(p,x,y,z)
 const t=add('Noticeboard','wood',2)
 for(let i=0;i<5;i++){
   const slat=group(g,(i-2)*.308,0,0)
   box(slat,wood,0,0,0,.308,.9,.054)
   box(slat,manila,0,0,.028,.308,.84,.01)
   t.piece(slat,.84)
 }
 for(let i=0;i<14;i++){
   const a=group(g,i<10?range(-.6,.62):range(-.7,.71),range(-.244,.245),.036+i*.002)
   a.rotation.z=range(-.24,.24)
   if(i<10)card(a,pages[i%5],0,0,0,.21,.29)
   else card(a,mat(i%2?0xdc9359:0xefcd4b),0,0,0,.115,.108)
   cyl(a,black,0,i<10?.125:.035,.003,.008,.008).rotation.x=PI/2
   add('Pinned note','paper',1,{minor:true,support:t.id}).piece(a,.012,'sheet')
 }
}

function graffiti(p){
 const map=painted(768,768,c=>{
  c.strokeStyle=c.fillStyle='#221e19';c.lineCap='round';c.lineWidth=24
  const stroke=fn=>{c.beginPath();fn();c.stroke()}
  stroke(()=>c.arc(380,370,281,-1.7,4.95))
  for(const x of [274,489])for(const d of [-1,1])stroke(()=>{c.moveTo(x-51,291+d*48);c.lineTo(x+51,291-d*48)})
  stroke(()=>{c.moveTo(198,411);c.bezierCurveTo(307,590,473,609,571,403)})
  for(let i=0;i<50;i++){
   let x=range(144,603),y=370+Math.sqrt(281**2-(x-380)**2)
   c.fillRect(x,y,rand()*4,rand()**3*105)
  }
  for(let i=0;i<32000;i++){c.clearRect(rand()*768,rand()*768,rand()*3,rand()*3)}
 })
 card(p,mat(0xffffff,.95,0,{map,transparent:true,depthWrite:false,opacity:.88}),1.45,2.06,-1.459,1.34,1.34).rotation.z=-.15
}


function desk(add,p){
 const t=add('Office desk','wood',3,{aim:v(.13,.786,.514),obstacle:true})
 for(let j=0;j<4;j++){
   const strip=group(p,0,.772,(j-1.5)*.26)
   box(strip,boards,0,0,0,2.34,.09,.26,.004)
   box(strip,black,0,-.056,0,2.27,.022,.25)
   t.piece(strip,5.5)
 }
 for(let x of [-1.046,1.046]){
   for(let z of [-.403,.403]){
     const leg=group(p,x,.347,z)
     box(leg,dustyMetal,0,0,0,.067,.7,.065,.004)
     box(leg,rubber,0,-.325,0,.078,.042,.08)
     t.piece(leg,2)
   }
   t.piece(box(p,steel,x,.135,0,.05,.036,.78),.85)
 }
 t.piece(box(p,black,0,.53,-.428,2.08,.31,.03),3.2)
 const onDesk=(name,kind,hp,extra={})=>add(name,kind,hp,{support:t.id,...extra})
 const keys=group(p,-.02,.819,.367,-.062)
 box(keys,ivory,0,.019,0,.539,.037,.174,.008)
 box(keys,black,0,.038,0,.515,.003,.149)
 const caps=painted(1024,320,(c,w,h)=>{
   c.font='bold 22px monospace';c.textAlign='center'
   for(let i=0;i<6;i++)for(let j=0;j<21;j++){
     const row=['F1234567890       -+','1234567890-=       79',' QWERTYUIOP[       46',' ASDFGHJKL;        13',' ZXCVBNM,.         0',''][i]
     c.fillStyle='#302d26';c.fillText(row[j]||'',(j+.5)*w/21,(i+.63)*h/6)
   }
 })
 const legend=mat(0xffffff,.7,0,{map:caps,alphaTest:.36})
 card(keys,legend,0,.055,0,.504,.144,-PI/2)
 for(let i=0;i<6;i++)for(let j=0;j<21;j++){
   if(i===5&&j>2&&j<11)continue
   box(keys,(i===0||j===0||j===15)?enamel:ivory,(j-10)*.024,.047,(i-2.5)*.024,.021,.014,.021)
 }
 box(keys,ivory,-.084,.047,.06,.19,.014,.02)
 onDesk('Keyboard','plastic',1).piece(keys,.73,'keyboard')
 onDesk('Mouse pad','rubber',1,{minor:true}).piece(box(p,rubber,.481,.82,.314,.3,.004,.282),.12,'sheet')
 const mouse=group(p,.457,.848,.31)
 box(mouse,ivory,0,0,0,.072,.055,.12,.025)
 box(mouse,black,0,.027,-.017,.002,.001,.052)
 cyl(mouse,ink,0,.027,-.023,.008,.009).rotation.z=PI/2
 onDesk('Mouse','plastic',1).piece(mouse,.12,'plastic')
 const cords=onDesk('Power leads','rubber',1,{minor:true})
 cords.piece(wire(p,ink,[[.45,.85,.26],[.449,.828,.09],[.57,.823,0],[.34,.823,-.34],[.23,.52,-.57]]),.05,'cord')
 cords.piece(wire(p,ink,[[-.17,.85,.3],[-.294,.826,.2],[-.44,.828,-.21],[-.36,.84,-.38]]),.05,'cord')
 for(let i=0;i<2;i++)cords.piece(wire(p,rubber,[[.05+i*.045,.82,-.31],[.04,.76,-.58],[.15,.06,-.71],[.56,.015,-.45+i*.12],[.95,.016,-.55],[1.65,.018,-1.36]]),.11,'cord')
 const sheets=onDesk('Paperwork','paper',1)
 for(let i=0;i<6;i++){
  const a=group(p,-.59+range(-.08,.08),.822+.001*i,.25+rand()*.08,range(-.42,.35))
  card(a,pages[i%5],0,0,0,.214,.28,-PI/2)
  sheets.piece(a,.012,'sheet')
 }
 files(add,p,.74,.819,-.29,5,t)
 let support=t
 for(let i=0;i<4;i++){
   const book=group(p,.92,.84+i*.04,.03,range(-.16,.09))
   box(book,paper,0,0,0,.284,.032,.206)
   const cover=fileColors[i]
   for(const y of [-.018,.018])box(book,cover,0,y,0,.29,.004,.21)
   box(book,cover,0,0,.102,.288,.04,.006)
   card(book,nameplates[i],-.052,0,.106,.135,.024)
   support=add('Ledger','paper',1,{support:support.id,minor:true}).piece(book,.61,'book')
 }
 const mug=group(p,.824,.82,.339,-.45)
 const glaze=mat(0x852f21,.19,.09)
 lathe(mug,glaze,[[0,0],[.052,0],[.058,.009],[.061,.138],[.06,.143],[.055,.143],[.053,.128],[.052,.016],[0,.016]])
 wire(mug,glaze,[[.054,.122,0],[.102,.116,0],[.102,.059,0],[.055,.038,0]],.009)
 cyl(mug,mat(0x1c0c05,.14),0,.103,0,.053,.003)
 onDesk('Coffee mug','ceramic',1).piece(mug,.4,'ceramic')
 const pens=onDesk('Pens','plastic',1,{minor:true})
 for(let i=0;i<3;i++){
   const pen=group(p,-.683+i*.088,.833,.287+i*.042,.36+i*.4)
   cyl(pen,i===1?steel:black,0,0,0,.006,.156).rotation.z=PI/2
   cyl(pen,chrome,.083,0,0,.006,.01,.002).rotation.z=-PI/2
   pens.piece(pen,.019)
 }
 return t
}
function light(p,color,power,x,y,z,dist){
 const l=new T.PointLight(color,power,dist,2)
 p.add(l);l.position.set(x,y,z);return l
}
function lamp(add,p,desk){
 const g=group(p,-.883,.826,-.195)
 const t=add('Desk lamp','metal',1,{support:desk.id,aim:v(-.69,1.46,-.116)})
 t.piece(cyl(g,black,0,.018,0,.142,.035,.114),1.13)
 for(let i of [-.022,.022]){
   t.piece(rod(g,black,[i,.016,0],[i-.13,.445,0],.01),.12)
   t.piece(rod(g,steel,[i-.13,.445,0],[i+.155,.74,.055],.009),.106)
 }
 for(let [x,y,z] of [[0,.075,0],[-.13,.445,0],[.155,.74,.055]]) {
   const bolt=cyl(g,steel,x,y,z,.034,.056);bolt.rotation.x=PI/2
   t.piece(bolt,.064)
 }
 const head=group(g,.19,.697,.068)
 head.rotation.z=.434;head.rotation.x=-.34
 lathe(head,steelOld,[[.156,-.16],[.153,-.148],[.103,-.044],[.082,-.015],[.048,0],[.046,.082],[0,.082]])
 const inner=mat(0xefe4cf,.51,.22,{side:T.BackSide,emissive:0x94531d});lathe(head,inner,[[.154,-.16],[.15,-.148],[.101,-.044],[.08,-.015],[.046,0],[0,.001]]);t.piece(head,.37)
 const lamp=group(g,.19,.697,.068)
 lamp.rotation.copy(head.rotation)
 t.piece(cyl(lamp,flat(0xffebbd),0,-.159,0,.153,.009),.057,'bulb')
 t.spots.push(halo(lamp,0,-.173,0,0xffb14e,.82,.63,.76))
 const spot=new T.SpotLight(0xffbd7a,4,4,1.13,.64,2)
 spot.position.set(-.62,1.35,-.077);spot.target.position.set(-.46,.8,.13)
 spot.castShadow=true;spot.shadow.mapSize.set(1024,1024);spot.shadow.bias=-.0004;spot.shadow.normalBias=.004
 spot.shadow.camera.near=.05;p.add(spot,spot.target)
 t.spots.push(spot,light(p,0xff983d,.7,-.71,1.23,-.033,2.6))
}

export function room(scene){
 const p=group(scene), catalog=fixtures(p),add=catalog.add
 const floorMat=scan('concrete_floor_damaged_01',2.6,2.45,0xcacdd5,.61,.11,1.2)
 const floor=card(p,floorMat,0,0,1.88,7.6,7.2,-PI/2)
 floor.userData.surface='Floor'
 box(p,brick,0,3.55,1.88,7.6,.1,7.2).userData.surface='Ceiling'
 box(p,brick,1.588,1.75,-1.55,4.424,3.5,.16)
 windows(add,p,-2.212,-1.55,3.176,0)
 windows(add,p,-3.72,.46,4.02,PI/2)
 box(p,masonry,-3.72,1.75,3.98,.16,3.5,3.02)
 box(p,masonry,3.72,1.75,1.88,.16,3.5,7.2)
 box(p,brick,0,1.75,5.395,7.6,3.5,.16)
 for(let i of [-3.56,-.62,2.28,3.57]){
   box(p,brick,i,1.75,-1.38,.212,3.5,.26)
   shadow(p,i,1.7,-1.455,.85,5.9,.87,0)
 }
 for(let z of [-.91,-.38,1.92,4.7]){
   const beam=add('Steel beam','metal',4)
   for(let i=0;i<4;i++)beam.piece(box(p,steelOld,(i-1.5)*1.84,3.36,z,1.84,.242,.14),18)
 }
 for(let i=0;i<4;i++){
   const y=2.87+i*.097
   const tube=add('Pipe','metal',2)
   for(let j=0;j<3;j++){
     const x=-.53+j*1.39
     tube.piece(rod(p,i===1?steelOld:steel,[x,y,-1.262],[x+1.39,y,-1.262],i===1?.05:.025),2.7)
     tube.piece(rod(p,black,[x,y,-1.262],[x+.033,y,-1.262],i===1?.058:.031),.24)
   }
 }
 const wires=add('Cabling','rubber',1)
 for(let i=0;i<3;i++)wires.piece(wire(p,rubber,[[-.56,3.19,-1.185],[.3,2.81+rand()*.3,-1.236],[1.25,2.69+rand()*.17,-1.14],[2.5,3.32,-.92]],.014),.35,'cord')
 const conduit=add('Conduit','metal',2)
 for(let i of [0,1,2])conduit.piece(rod(p,steel,[2.32+i*.078,.01,-1.132],[2.32+i*.078,3.45,-1.132],.023),3)
 for(let y of [1.1,1.21,1.32])conduit.piece(box(p,steel,2.37,y,-1.087,.225,.033,.065),.11)
 for(let i of [-1,1]){
  const trim=add('Skirting','wood',2,{minor:true})
  const end=add('Skirting','wood',2,{minor:true})
  for(let k=0;k<5;k++){
    trim.piece(box(p,black,i*3.613,.083,1.9+(k-2)*1.35,.067,.166,1.35),1.9)
    end.piece(box(p,black,(k-2)*1.45,.083,i*3.35+1.914,1.45,.166,.064),1.9)
  }
 }
 pinboard(add,p,.236,1.923,-1.405)
 graffiti(p)
 const top=desk(add,p)
 lamp(add,p,top)
 shelf(add,p,2.92,-.935,-.115)
 shelf(add,p,-3.2,1.65,PI/2)
 shelf(add,p,1.93,4.955,PI)
 shelf(add,p,3.27,2.34,-PI/2)
 let prev
 for(let i=0;i<3;i++)prev=archive(add,p,-2.86,i*.325,-.756,rand()*.27,prev)
 prev=archive(add,p,-2.292,0,-.12,-.25)
 archive(add,p,-2.32,.325,-.14,-.13,prev)
 prev=archive(add,p,2.735,0,.054,.316)
 archive(add,p,2.56,.325,.084,.55,prev)
 archive(add,p,.699,0,-.11,-.14)
 for(let i=0;i<26;i++){
   const page=group(p,range(-3.19,3.26),.004+i*.00009,range(-.7,2.6),range(0,PI))
   card(page,pages[i%5],0,0,0,.215,.292,-PI/2)
   add('Loose paper','paper',1,{minor:true}).piece(page,.009,'sheet')
 }
 const rubble=group(p)
 for(let i=0;i<820;i++){
   const s=rand()**4*.039+.003
   const x=range(-3.5,3.5),z=i%3?range(-1.28,.65):range(-1.2,4.9)
   const b=box(rubble,i%2?black:manila,x,.002,z,s,.002,s*rand())
   b.rotation.y=rand()*PI;b.castShadow=false
 }
 batch(rubble)
 const heater=add('Radiator','metal',3)
 for(let i=0;i<24;i++)heater.piece(box(p,enamel,-3.27+i*.084,.384,-1.173,.067,.58,.218,.014),1.75)
 for(let y of [.18,.59])heater.piece(rod(p,steel,[-3.42,y,-1.168],[-1.14,y,-1.168],.032),1.64)
 const door=group(p,-.43,0,5.196,PI)
 const exit=add('Fire door','metal',3)
 for(let i=0;i<4;i++){
   const slab=group(door,0,.293+i*.587,0)
   box(slab,black,0,0,0,1.37,.586,.14)
   box(slab,enamel,0,0,.079,1.239,.572,.034)
   exit.piece(slab,8.4)
 }
 exit.piece(box(door,steel,0,.96,.136,1.079,.092,.062),1.76)
 const sign=add('Exit sign','glass',1)
 sign.piece(card(door,label('EXIT','#601612','#fff3d7',2.7),0,2.58,.101,.46,.17),.3,'pane')
 sign.spots.push(light(p,0xff4a22,1.6,-.43,2.56,4.92,2))
 for(let z of [-.32,3.4]){
   const t=add('Strip light','glass',1,{aim:v(0,2.96,z)})
   t.piece(box(p,steel,0,3.021,z,2.24,.088,.316),3)
   for(let x of [-.89,.89])t.piece(rod(p,black,[x,3,z],[x,3.48,z],.007),.16)
   for(let a of [-.084,.084])t.piece(rod(p,flat(0xd3efff),[-1.058,2.959,z+a],[1.058,2.959,z+a],.021),.4,'bulb')
   t.spots.push(halo(p,0,2.93,z,0x99cfff,3.54,.53,.34),light(p,0xb5deff,z>1?2.6:1.85,0,2.787,z,5.3))
 }
 const moon=light(p,0x67bbff,7.8,-2.203,1.845,-1.106,5)
 const bounce=light(p,0xffae65,2.9,2.75,1.52,.37,4.58)
 const sun=new T.DirectionalLight(0xffce89,7)
 sun.castShadow=true;sun.shadow.mapSize.set(2048,2048)
 Object.assign(sun.shadow.camera,{left:-5,right:5,top:4,bottom:-4,near:.1,far:22})
 sun.shadow.normalBias=.006;sun.shadow.bias=-.00014
 const sky=new T.HemisphereLight(0xbddeff,0xd6a379,.43)
 scene.add(sun,sun.target,sky)
 const sunset=tex('sunset.webp'),night=tex('city.webp')
 for(const a of [sunset,night])a.mapping=T.EquirectangularReflectionMapping
 function setTime(day){
   sun.position.set(-9,day?2.85:5,day?4.7:-3.4)
   sun.target.position.set(0,.57,.56)
   sun.color.set(day?0xffc07c:0x91bcff);sun.intensity=day?10.5:3.1
   sky.intensity=day?.44:.29
   moon.color.set(day?0xc2defe:0x69baff);moon.intensity=day?3.4:6.8
   bounce.intensity=day?2.1:3.9
   scene.background=day?sunset:night
   scene.backgroundIntensity=day?4.32:1.25
   scene.backgroundRotation.set(0,day?2.57:2.25,0)
   scene.environmentIntensity=day?.25:.17
 }
 setTime(true)
 return {shell:p,spawn:catalog.spawn,sun,setTime,desk:top.id}
}
