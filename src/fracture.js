// Clip a rectangle against each pair of perpendicular bisectors. The resulting
// convex cells tile the original pane and can be used directly as rigid hulls.
export function fracture(width,height,x,y,count,random=Math.random){
 const w=width/2,h=height/2
 x=Math.max(-w*.92,Math.min(w*.92,x))
 y=Math.max(-h*.92,Math.min(h*.92,y))
 const seeds=[[x,y]]
 for(let i=1;i<count;i++){
   const r=(i/count)**1.65,theta=i*2.39996+random()*.7
   const dx=Math.cos(theta),dy=Math.sin(theta)
   const limit=Math.min((Math.sign(dx)*w-x)/dx,(Math.sign(dy)*h-y)/dy)
   seeds.push([x+dx*r*limit,y+dy*r*limit])
 }
 return seeds.map(([cx,cy],idx)=>{
   let poly=[[-w,-h],[w,-h],[w,h],[-w,h]]
   for(let j=0;j<seeds.length;j++){
     if(idx===j)continue
     const [px,py]=seeds[j],dx=px-cx,dy=py-cy
     const dist=([a,b])=>dx*(a-(cx+px)/2)+dy*(b-(cy+py)/2)
     const clipped=[]
     let a=poly.at(-1)
     for(const b of poly){
       const da=dist(a),db=dist(b)
       if((da<0)!==(db<0)){
         const t=da/(da-db)
         clipped.push([a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t])
       }
       if(db<=0)clipped.push(b)
       a=b
     }
     poly=clipped
   }
   let area=0,mx=0,my=0
   for(let i=0;i<poly.length;i++){
     const a=poly[i],b=poly[(i+1)%poly.length],cross=a[0]*b[1]-b[0]*a[1]
     area+=cross;mx+=(a[0]+b[0])*cross;my+=(a[1]+b[1])*cross
   }
   mx/=3*area;my/=3*area
   return {x:mx,y:my,area:area/2,points:poly.map(([a,b])=>[a-mx,b-my])}
 }).filter(c=>c.area>1e-9)
}
