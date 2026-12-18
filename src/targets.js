import * as T from 'three'
import {PI,rand,range,v,mat,flat,group,box,card,cyl,rod,wire,shadow,halo,label,painted,batch,black,steel,chrome,rubber,ivory,ink,paper,leather,enamel} from './art.js'
import {TARGETS} from './game.js'

function crtScreen(){
 const map=painted(768,576,(c,w,h)=>{
  const b=c.createRadialGradient(385,279,0,380,290,477)
  b.addColorStop(0,'#4ac0c2');b.addColorStop(.74,'#206779');b.addColorStop(1,'#0d202c')
  c.fillStyle=b;c.fillRect(0,0,w,h)
  c.fillStyle='#ceffff';c.font='bold 137px monospace';c.textAlign='center';c.fillText('17:42',384,291)
  c.font='bold 27px monospace';c.fillText('S Y S T E M    I D L E',384,367)
  for(let i=0;i<h;i+=4){
   c.fillStyle='rgba(0,13,18,.34)';c.fillRect(0,i,w,2)
   c.fillStyle='rgba(255,255,255,'+rand()*.095+')';c.fillRect(0,i+2,w,1)
  }
 })
 return mat(0x151e21,.35,.13,{emissiveMap:map,emissive:0xffffff,emissiveIntensity:1.07})
}
const screenMaterial=crtScreen(), casing=mat(0xaca28a,.55), red=mat(0x9b3221,.5),folder=mat(0xb09155)
const badge=label('R O P A T U','#aca593','#181c19',6)
const note=label('CALL IT!','#eab953','#452216',1.8)
const tags=['A  –  F','G  –  L','M  –  R','S  –  Z'].map(t=>label(t))
const defaultHP=TARGETS.map(x=>x.hp)
function target(p,i,x,z,ry,aim){
 const o=group(p,x,0,z,ry)
 return {...TARGETS[i],hp:defaultHP[i],root:o,parts:[],aim:o.localToWorld(v(...aim)),spots:[]}
}
function part(t,x,y,z,w,h,d,mass,threshold=0,kind=t.kind){
 const obj=group(t.root,x,y,z)
 t.parts.push({obj,size:[w,h,d],mass,threshold,kind})
 return obj
}
function monitor(p){
 const t=target(p,0,0,-.089,-.075,[0,1.207,.293])
 const base=part(t,0,.876,0,.48,.11,.43,2)
 box(base,casing,0,-.02,0,.475,.068,.43,.021)
 cyl(base,black,0,.011,0,.169,.028)
 cyl(base,ivory,0,.041,0,.164,.048,.186)
 const core=part(t,0,1.208,-.089,.593,.485,.362,6,0,'metal')
 box(core,casing,0,.004,-.016,.589,.481,.349,.043)
 box(core,black,0,0,.171,.559,.43,.036,.012)
 for(let side of [-1,1])for(let i=0;i<17;i++){
   box(core,ink,side*.295,.086,-.146+i*.013,.002,.152,.005)
   box(core,ink,side*.166,.245,-.146+i*.013,.129,.003,.005)
 }
 for(let i of [-1,1]){
   const rim=part(t,0,1.213+i*.245,.179,.682,.073,.196,1.15)
   box(rim,ivory,0,0,0,.691,.078,.194,.015)
   const side=part(t,i*.316,1.213,.18,.057,.408,.19,.5)
   box(side,ivory,0,0,0,.063,.426,.193,.009)
   if(i<0){
    card(rim,badge,-.212,0,.0975,.122,.021)
    card(rim,note,.273,-.042,.123,.102,.069).rotation.z=-.14
    for(let j=0;j<5;j++)box(rim,black,.066+j*.03,0,.098,.016,.009,.006)
    cyl(rim,flat(0x95ff75),.23,0,.1,.006,.004).rotation.x=PI/2
    cyl(rim,casing,.273,0,.103,.018,.012).rotation.x=PI/2
   }
 }
 const glass=part(t,0,1.212,.214,.558,.407,.118,1.2,0,'screen')
 box(glass,black,0,0,0,.575,.43,.113,.041)
 t.display=box(glass,screenMaterial,0,0,.016,.577,.425,.12,.039)
 const glow=halo(t.root,0,1.22,.361,0x4afaff,1.15,.84,.18)
 const light=new T.PointLight(0x5edfff,.12,1.6)
 light.position.set(0,1.016,.55);t.root.add(light)
 t.spots.push(light,glow,shadow(t.root,0,.821,0,.994,.85))
 t.damage=(impact)=>{
   if(t.display.material===screenMaterial)t.display.material=screenMaterial.clone()
   const m=t.display.material;m.userData.temporary=true
   m.emissiveIntensity=t.hp===1?.025:.63
   light.intensity*=.43;glow.material.opacity*=.65
   const a=glass.worldToLocal(impact.clone())
   const cracks=painted(512,384,c=>{
     c.translate(T.MathUtils.clamp(256+a.x*940,76,431),T.MathUtils.clamp(192-a.y*900,56,310))
     c.strokeStyle='#dfffff'
     for(let i=0;i<19;i++){
       c.rotate(.33);c.beginPath();c.moveTo(0,0);c.lineWidth=range(1,3)
       for(let k=1;k<10;k++)c.lineTo(k*27,range(-7,7))
       c.stroke()
       for(let k=0;k<4;k++){c.beginPath();let d=range(12,126);c.moveTo(d,0);c.lineTo(d+range(0,22),.37*d);c.lineWidth=1;c.stroke()}
     }
   })
   const fracture=flat(0xdbffff,{map:cracks,transparent:true,depthWrite:false})
   fracture.userData={temporary:true,ownMap:true}
   card(glass,fracture,0,0,.078,.54,.394)
 }
 return t
}
function chair(p){
 const t=target(p,1,-1.139,.884,.88,[0,.895,-.22])
 const foot=part(t,0,.087,0,.693,.17,.695,3.65)
 for(let i=0;i<5;i++){
   const a=group(foot,0,0,0,i*2*PI/5)
   box(a,black,0,.028,.189,.062,.046,.388,.013).rotation.x=.124
   rod(a,steel,[0,.061,0],[0,.017,.362],.011)
   for(let x of [-.024,.024])cyl(a,rubber,x,-.041,.366,.044,.034).rotation.z=PI/2
   cyl(a,steel,0,-.041,.366,.016,.086).rotation.z=PI/2
 }
 const pole=part(t,0,.301,0,.125,.267,.125,1.25)
 cyl(pole,black,0,-.041,0,.068,.184)
 cyl(pole,chrome,0,.083,0,.04,.096)
 rod(pole,black,[0,.11,0],[.302,.079,0],.012)
 const seat=part(t,0,.516,0,.614,.169,.56,2.5)
 box(seat,black,0,-.057,0,.586,.076,.521,.034)
 box(seat,leather,0,.001,.01,.641,.146,.59,.07)
 box(seat,leather,0,.039,.04,.52,.103,.509,.05)
 const back=part(t,0,.914,-.302,.628,.77,.181,3.1)
 back.rotation.x=-.143
 box(back,black,0,0,-.032,.606,.797,.131,.065)
 box(back,leather,0,0,.011,.63,.803,.158,.079)
 for(let i=0;i<4;i++)box(back,leather,0,-.292+i*.19,.064,.531,.209,.132,.065)
 for(let x of [-.279,.279])box(back,leather,x,.005,.053,.105,.73,.127,.052)
 for(let i of [-1,1]){
   const a=part(t,.356*i,.637,0,.088,.285,.443,.741,i<0?2:1)
   box(a,leather,0,.131,0,.094,.067,.457,.029)
   wire(a,steel,[[0,.124,.18],[0,-.064,.165],[-.094*i,-.139,0],[0,-.056,-.172],[0,.117,-.175]],.025)
 }
 t.spots.push(shadow(t.root,0,.004,0,1.58,1.47))
 t.damage=()=>{back.rotation.z+=.064;back.rotation.x-=.063;seat.rotation.y+=.106}
 return t
}
function cabinet(p){
 const t=target(p,2,1.527,.108,-.257,[0,.934,.36])
 for(let i of [-1,1]){
  const side=part(t,i*.32,.827,0,.032,1.596,.679,5)
  box(side,enamel,0,0,0,.034,1.604,.688,.006)
  const cap=part(t,0,.832+.814*i,0,.684,.043,.692,2.8,i>0?2:0)
  box(cap,enamel,0,0,0,.69,.045,.704,.005)
 }
 const rear=part(t,0,.83,-.32,.59,1.58,.04,4.7)
 box(rear,black,0,0,0,.599,1.582,.042)
 const drawers=[]
 for(let i=0;i<4;i++){
  let drawer=part(t,0,1.426-i*.393,.055,.59,.373,.596,3.2, [3,1,0,0][i])
  drawers.push(drawer)
  box(drawer,enamel,0,0,.279,.604,.379,.038,.006)
  box(drawer,steel,0,-.161,0,.571,.029,.554)
  for(let x of [-.274,.274])box(drawer,steel,x,-.031,0,.019,.258,.534)
  box(drawer,steel,0,.069,.301,.199,.069,.009)
  card(drawer,tags[i],0,.069,.307,.171,.046)
  box(drawer,chrome,0,-.031,.343,.201,.03,.023,.007)
  for(let x of [-.089,.089])box(drawer,chrome,x,-.031,.322,.022,.03,.057)
  for(let j=0;j<12;j++){
    box(drawer,j%2?paper:folder,0,-.021,-.233+j*.04,.466,.246+rand()*.042,.037).rotation.x=-.04
  }
 }
 t.spots.push(shadow(t.root,0,.004,0,1.56,1.47))
 t.damage=()=>{
   for(let [i,d] of drawers.entries())if(d.parent===t.root)d.position.z+=range(.029,.089)*(i%2?1:.8)
 }
 return t
}
export function targets(scene){
 const list=[monitor(scene),chair(scene),cabinet(scene)]
 for(const t of list)for(const {obj} of t.parts){batch(obj);obj.userData.target=t.id}
 return list
}
