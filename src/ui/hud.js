import {homeLot} from '../world/homeSite.js'
import {housePoint,houseLots} from '../world/villageHouse.js'
import {schoolPoint} from '../world/schoolSite.js'
import {tailorPoint} from '../world/tailorSite.js'
import {gx,gz,islandRadius} from '../world/gajGrah.js'
import {grounds} from '../world/melaDistrict.js'
import {plots,mx,mz,scale as fairScale} from '../world/melaSite.js'
import {networkFor,distance} from '../world/routes.js'
import {pointN,wallsN} from '../world/naulakhaSite.js'
import {X,Z} from '../data/map.js'
const $=s=>document.querySelector(s)
const colors=['#ffcc57','#ff9968','#f393cc','#65e9e1','#b99aff','#83c8ff','#ff95be','#ff934d','#e6cf76','#eabbff','#abe58c','#ffbd86','#ffabc0']
function drawMap(ctx,world,homes,scale,mini,x=0,z=0){
  const limit=380/scale
  const visible=(a,b)=>Math.abs(a-x)<(mini?limit:ctx.canvas.width/(2*scale))+90&&Math.abs(b-z)<(mini?limit:ctx.canvas.height/(2*scale))+90
  ctx.fillStyle='#273442';ctx.fillRect(-X,-Z,2*X,2*Z)
  function path(line){
    line.forEach(([a,b],i)=>i?ctx.lineTo(a,b):ctx.moveTo(a,b))
  }
  ctx.fillStyle='#475562'
  ctx.beginPath()
  for(const h of homes)for(const rings of h.parts)if(visible(...rings[0][0]))path(rings[0])
  ctx.fill('evenodd')
  ctx.fillStyle='#c28c95'
  ctx.beginPath()
  path(homeLot)
  ctx.fill()
  for(const [i,lot] of houseLots.entries()){
    ctx.fillStyle=i?'#567a93':'#948767'
    ctx.beginPath()
    path(lot.map(([a,b])=>{
      const q=housePoint(a,b)
      return [q.x,q.z]
    }))
    ctx.fill()
  }
  ctx.fillStyle='#475562'
  for(const [u,v,w,d] of wallsN){
    const center=pointN(u,v)
    if(!visible(center.x,center.z))continue
    ctx.beginPath()
    path([[-1,-1],[1,-1],[1,1],[-1,1]].map(([a,b])=>{
      const q=pointN(u+a*w/2,v+b*d/2)
      return [q.x,q.z]
    }))
    ctx.fill()
  }
  ctx.fillStyle='#b96b44'
  for(const [u,v,w,d] of plots)ctx.fillRect(mx+(u-w/2)*fairScale,mz+(v-d/2)*fairScale,w*fairScale,d*fairScale)
  for(const ground of grounds){
    ctx.fillStyle='#'+ground.color.toString(16).padStart(6,'0')
    ctx.beginPath();path(ground.corners);ctx.fill()
  }
  ctx.fillStyle='#af7eb4'
  ctx.beginPath()
  path([[-7,-7.2],[1.55,-7.2],[1.55,0],[-1.55,0],[-1.55,-1.5],[-7,-1.5]].map(([u,v])=>{
    const {x,z}=tailorPoint(u,v)
    return [x,z]
  }))
  ctx.fill()
  ctx.fillStyle='#e6b765'
  ctx.beginPath()
  path([[-10,-12],[10,-12],[10,-1],[-10,-1]].map(([u,v])=>{
    const {x,z}=schoolPoint(u,v)
    return [x,z]
  }))
  ctx.fill()
  ctx.fillStyle='#197c92'
  for(const rings of world.water){ctx.beginPath();rings.forEach(path);ctx.fill('evenodd')}
  ctx.lineCap='round'
  for(const [roads,c,weight] of [[world.rivers,'#197c92',2],[world.roads,'#d0d5d7',1.4],[world.roads,'#fff5dd',2.3]]){
    ctx.strokeStyle=c
    ctx.beginPath()
    for(const {a,b,dx,dz,w} of roads){
      if(weight===2.3&&w<8)continue
      if(mini&&(Math.abs(a+dx/2-x)>limit+Math.abs(dx)/2||Math.abs(b+dz/2-z)>limit+Math.abs(dz)/2))continue
      ctx.moveTo(a,b);ctx.lineTo(a+dx,b+dz)
    }
    ctx.lineWidth=mini?(weight===2?12:weight===2.3?8:4.4):Math.max(weight/scale,weight===2.3?7:weight===2?10:3.2)
    ctx.stroke()
  }
  ctx.beginPath();ctx.arc(gx,gz,islandRadius,0,Math.PI*2);ctx.fillStyle='#e6cf76';ctx.fill()
  ctx.beginPath();world.rails.forEach(path)
  ctx.strokeStyle='#a99480';ctx.lineWidth=mini?1.9:1/scale;ctx.setLineDash([8,6]);ctx.stroke();ctx.setLineDash([])
}
function arrow(ctx,x,y,a,size){
  ctx.save();ctx.translate(x,y);ctx.rotate(-a);ctx.scale(size,size)
  ctx.beginPath();ctx.moveTo(0,-1);ctx.lineTo(.74,.84);ctx.lineTo(0,.5);ctx.lineTo(-.74,.84);ctx.closePath()
  ctx.strokeStyle='#101723';ctx.lineWidth=.32;ctx.lineJoin='round';ctx.stroke();ctx.fillStyle='#65ffe3';ctx.fill();ctx.restore()
}
export function hud(nav,world,homes){
  const {p,jump}=nav,modal=$('#pause'),ctx=$('#radar canvas').getContext('2d')
  const ride=$('#ride')
  ride.onclick=()=>{ride.blur();nav.mount()}
  const atlas=$('#atlas canvas'),map=atlas.getContext('2d')
  const base=document.createElement('canvas');base.width=atlas.width;base.height=atlas.height
  const g=base.getContext('2d'),sx=base.width/(2*X),sz=base.height/(2*Z)
  const patch=document.createElement('canvas');patch.width=patch.height=760
  const local=patch.getContext('2d'),zoom=1.52
  const status=$('#routeStatus'),guide=$('#guide'),clear=$('#clearRoute')
  const networks=new Map()
  let cx=Infinity,cz=Infinity,level=1,mx=0,mz=0,dirty=true,drag
  let pin,route,solve,previous
  const metres=d=>d>=1000?(d/1000).toFixed(2)+' km':Math.round(d)+' m'
  function updateRoute(){
    if(!pin)return
    if(distance(p,pin)<5){
      setPin(null)
      status.textContent='Waypoint reached'
      return
    }
    if(!previous||previous.mounted!==p.mounted){
      if(!networks.has(p.mounted))networks.set(p.mounted,networkFor(world.roads,p.mounted))
      solve=networks.get(p.mounted)(pin)
    }else if(distance(previous,p)<1)return
    previous={x:p.x,z:p.z,mounted:p.mounted}
    route=solve(p)
    const info=route?metres(route.length):'No connected road'
    guide.textContent='◆  '+info
    status.textContent=(pin.name||'Waypoint')+' · '+info
    guide.hidden=false
  }
  function setPin(dest){
    pin=dest
    previous=route=solve=null
    $('#roadJump').hidden=clear.hidden=guide.hidden=!pin
    status.textContent='Click the map to set a waypoint'
    if(pin)updateRoute()
    if(modal.open)paint()
  }
  function guidance(c,scale){
    if(!pin)return
    c.save()
    c.lineCap=c.lineJoin='round'
    const stroke=(a,b)=>{
      c.beginPath();c.moveTo(a.x,a.z);c.lineTo(b.x,b.z);c.stroke()
    }
    if(route){
      const pts=route.points
      c.beginPath()
      for(const q of pts)c.lineTo(q.x,q.z)
      c.strokeStyle='#241433';c.lineWidth=12/scale;c.stroke()
      c.strokeStyle='#d48aff';c.lineWidth=7/scale;c.stroke()
      c.lineWidth=4/scale;c.setLineDash([6/scale,7/scale])
      stroke(p,pts[0]);stroke(pts.at(-1),pin)
      c.setLineDash([])
    }
    c.translate(pin.x,pin.z);c.scale(1/scale,1/scale);c.rotate(Math.PI/4)
    c.fillStyle='#bd53ff';c.strokeStyle='white';c.lineWidth=3
    c.fillRect(-11,-11,22,22);c.strokeRect(-11,-11,22,22)
    c.restore()
  }
  function close(){modal.close();p.paused=false;$('#radar').blur();refresh()}
  function travel(place){
    if(jump(place)){setPin(null);close()}
    else status.textContent='No clear landing here. Choose another road.'
  }
  const markers=world.places.map((dest,i)=>{
    const li=document.createElement('button'),marker=document.createElement('button')
    li.innerHTML='<i>'+(i+1)+'</i>'+dest.name
    marker.textContent=i+1;marker.title='Route to '+dest.name;marker.setAttribute('aria-label',marker.title)
    for(const b of [li,marker])b.style.setProperty('--pin',colors[i])
    li.onclick=()=>travel(dest)
    marker.onclick=()=>setPin(dest)
    $('#list').append(li);$('#atlas').append(marker)
    return marker
  })
  function paint(){
    const w=atlas.clientWidth,h=atlas.clientHeight
    const ax=sx*level,az=sz*level
    if(dirty){
      g.setTransform(ax,0,0,az,base.width/2-mx*ax,base.height/2-mz*az)
      drawMap(g,world,homes,ax,false,mx,mz)
      dirty=false
    }
    map.drawImage(base,0,0)
    map.save();map.setTransform(g.getTransform())
    guidance(map,ax)
    map.restore()
    const pixel=q=>[(.5+(q.x-mx)*level/(2*X))*w,(.5+(q.z-mz)*level/(2*Z))*h]
    const [u,v]=pixel(p)
    arrow(map,u/w*atlas.width,v/h*atlas.height,p.yaw,24)
    world.places.forEach((dest,i)=>{
      const [x,y]=pixel(dest)
      const px=x+([36,-36,0,0,0,0,31,0,10,0,-27,32][i]||0),py=y+([0,0,-36,0,0,0,-24,0,-25,0,-31,-21][i]||0)
      markers[i].hidden=x<0||x>w||y<0||y>h
      markers[i].style.left=px+'px';markers[i].style.top=py+'px'
      map.beginPath();map.moveTo(x/w*atlas.width,y/h*atlas.height);map.lineTo(px/w*atlas.width,py/h*atlas.height)
      map.strokeStyle=colors[i];map.lineWidth=3;map.stroke()
    })
    $('#zoomLevel').textContent=Number(level.toFixed(1))+'×'
    $('#zoomIn').disabled=level>=24
    $('#zoomOut').disabled=level<=1
  }
  let pending=0
  function view(x,z){
    const clamp=(v,b)=>Math.max(-b,Math.min(b,v))
    mx=clamp(x,X*(1-1/level));mz=clamp(z,Z*(1-1/level))
    dirty=true
    if(!pending)pending=requestAnimationFrame(()=>{pending=0;if(modal.open)paint()})
  }
  function zoomAt(factor,x=mx,z=mz){
    const old=level
    level=Math.max(1,Math.min(24,level*factor))
    view(x+(mx-x)*old/level,z+(mz-z)*old/level)
  }
  function coords(e){
    const r=atlas.getBoundingClientRect()
    return {x:mx+((e.clientX-r.left)/r.width*2-1)*X/level,z:mz+((e.clientY-r.top)/r.height*2-1)*Z/level}
  }
  $('#atlas').addEventListener('wheel',e=>{
    e.preventDefault()
    const {x,z}=coords(e)
    zoomAt(Math.exp(-e.deltaY*(e.deltaMode ? .05 : .0025)),x,z)
  },{passive:false})
  atlas.onpointerdown=e=>{
    if(e.button!==0||!e.isPrimary)return
    drag={x:e.clientX,y:e.clientY,mx,mz}
    atlas.setPointerCapture(e.pointerId)
  }
  atlas.onpointermove=e=>{
    if(!drag||!e.isPrimary)return
    const dx=e.clientX-drag.x,dy=e.clientY-drag.y
    if(!drag.moved&&Math.hypot(dx,dy)<5)return
    drag.moved=true
    atlas.style.cursor='grabbing'
    view(drag.mx-dx*2*X/level/atlas.clientWidth,drag.mz-dy*2*Z/level/atlas.clientHeight)
  }
  atlas.onpointerup=e=>{
    if(drag&&e.isPrimary&&!drag.moved)setPin(coords(e))
  }
  atlas.onlostpointercapture=()=>{drag=null;atlas.style.cursor=''}
  $('#zoomIn').onclick=()=>zoomAt(1.6)
  $('#zoomOut').onclick=()=>zoomAt(1/1.6)
  $('#locate').onclick=()=>{level=Math.max(6,level);view(p.x,p.z)}
  $('#zoomLevel').onclick=()=>{level=1;view(0,0)}
  clear.onclick=()=>setPin(null)
  $('#roadJump').onclick=()=>{
    if(!pin)return
    const pos=world.near(pin.x,pin.z)
    travel({...pos,name:pos.r.p.name||'Sonepur'})
  }
  const fair=$('#fairDialog'),zoomMap=$('#fairZoom')
  const district=$('#fairZoom canvas'),sketch=$('#fairZoom img')
  const switches=document.querySelectorAll('#fairMaps button')
  switches.forEach((button,i)=>button.onclick=()=>{
    district.hidden=i!==0;sketch.hidden=i===0
    switches.forEach((b,j)=>b.setAttribute('aria-pressed',i===j))
    zoomMap.setAttribute('aria-pressed','false')
  })
  $('#fairGuide').onclick=()=>{
    const c=district.getContext('2d')
    c.save()
    c.translate(800,585);c.translate(-510,-1160)
    drawMap(c,world,homes,1,false,510,1160)
    c.font='bold 28px Arial';c.textAlign='center';c.textBaseline='middle'
    for(const [i,stop] of world.fairStops.entries()){
      c.beginPath();c.arc(stop.x,stop.z,27,0,Math.PI*2)
      c.fillStyle='#ffc467';c.fill();c.lineWidth=5;c.strokeStyle='#111927';c.stroke()
      c.fillStyle='#111927';c.fillText(String(i+1),stop.x,stop.z+1)
    }
    c.restore()
    fair.showModal()
  }
  $('#fairBack').onclick=()=>fair.close()
  zoomMap.onclick=()=>zoomMap.setAttribute('aria-pressed',zoomMap.getAttribute('aria-pressed')!=='true')
  for(const [i,dest] of world.fairStops.entries()){
    const row=document.createElement('div'),label=document.createElement('span')
    const number=document.createElement('b')
    number.textContent=i+1
    label.textContent=dest.name
    row.append(number,label)
    for(const action of ['Route','Travel']){
      const button=document.createElement('button')
      button.textContent=action
      button.setAttribute('aria-label',action+' to '+dest.name)
      button.onclick=()=>{
        fair.close()
        if(action==='Travel')travel(dest)
        else{
          setPin(dest)
          level=3
          view(dest.x,dest.z)
        }
      }
      row.append(button)
    }
    $('#fairStops').append(row)
  }
  function toggle(){
    if(fair.open)return fair.close()
    if(modal.open)return close()
    p.paused=true;modal.showModal();paint()
  }
  $('#resume').onclick=close;$('#radar').onclick=toggle
  modal.oncancel=e=>{e.preventDefault();close()}
  window.addEventListener('resize',()=>{if(modal.open)paint()})
  window.addEventListener('keydown',e=>{if(!document.querySelector('#garage').open&&!e.repeat&&e.code==='KeyM'&&!e.metaKey&&!e.ctrlKey)toggle()})
  function refresh(){
    updateRoute()
    if(Math.hypot(p.x-cx,p.z-cz)>96){
      cx=p.x;cz=p.z
      local.setTransform(zoom,0,0,zoom,380-cx*zoom,380-cz*zoom)
      local.fillStyle='#15212e';local.fillRect(cx-260,cz-260,520,520)
      drawMap(local,world,homes,zoom,true,cx,cz)
    }
    ctx.setTransform(1,0,0,1,210,210);ctx.clearRect(-210,-210,420,420)
    function circle(x,y,r,c,stroke=0){
      ctx.beginPath();ctx.arc(x,y,r,0,Math.PI*2)
      if(stroke){ctx.lineWidth=stroke;ctx.strokeStyle=c;ctx.stroke()}
      else{ctx.fillStyle=c;ctx.fill()}
    }
    circle(0,0,206,'#111a25')
    ctx.save();circle(0,0,196,'#172032');ctx.clip()
    ctx.rotate(p.view);ctx.drawImage(patch,-380+(cx-p.x)*zoom,-380+(cz-p.z)*zoom)
    ctx.scale(zoom,zoom);ctx.translate(-p.x,-p.z)
    guidance(ctx,zoom)
    ctx.restore()
    circle(0,0,196,'#ffffffb0',3)
    const used=[]
    ctx.textAlign='center';ctx.textBaseline='middle';ctx.font='900 23px Arial'
    // Keep the turns unobstructed while navigating.
    if(!pin)for(const [i,place] of world.places.entries()){
      const dx=place.x-p.x,dz=place.z-p.z
      let a=Math.atan2(dz,dx)+p.view,r=Math.min(160,Math.max(59,Math.hypot(dx,dz)*zoom))
      let x=r*Math.cos(a),y=r*Math.sin(a)
      for(let n=0;n<30&&used.some(([u,v])=>Math.hypot(x-u,y-v)<43);n++){
        a+=44/r;x=r*Math.cos(a);y=r*Math.sin(a)
      }
      used.push([x,y]);circle(x,y,21,'#111927');circle(x,y,17,colors[i])
      ctx.fillStyle='#13202d';ctx.fillText(i+1,x,y+1)
    }
    const nx=Math.sin(p.view)*191,ny=-Math.cos(p.view)*191
    circle(nx,ny,18,'#111927');ctx.fillStyle='white';ctx.fillText('N',nx,ny)
    if(pin){
      // Put the edge indicator on the first exit of the route, not on
      // the straight bearing to a distant destination beyond a bend.
      const path=route?[...route.points,pin]:[pin]
      let last=p
      for(const q of path){
        if(distance(p,q)*zoom<=181){last=q;continue}
        const dx=q.x-last.x,dz=q.z-last.z,u=last.x-p.x,v=last.z-p.z
        const dot=u*dx+v*dz,len2=dx*dx+dz*dz
        const t=(Math.sqrt(Math.max(0,dot*dot+len2*((181/zoom)**2-u*u-v*v)))-dot)/len2
        const a=Math.atan2(v+t*dz,u+t*dx)+p.view
        const x=Math.cos(a)*181,y=Math.sin(a)*181
        circle(x,y,14,'#fff');circle(x,y,10,'#bb57ff')
        break
      }
    }
    arrow(ctx,0,0,p.yaw-p.view,26)
    if(!p.mounted){
      const x=p.bx-p.x,z=p.bz-p.z
      const angle=Math.atan2(z,x)+p.view,distance=Math.min(171,Math.max(28,Math.hypot(x,z)*zoom))
      circle(distance*Math.cos(angle),distance*Math.sin(angle),10,'#ff6269')
    }
    const speed=Math.round(Math.abs(p.speed)*3.6)
    $('#speed strong').textContent=String(speed).padStart(3,'0')
    $('#bar div').style.width=Math.max(2,speed/112*100)+'%'
    let name='Sonepur',nearest=16
    for(const dest of world.places){
      const distance=Math.hypot(dest.x-p.x,dest.z-p.z)
      if(distance<nearest){name=dest.name;nearest=distance}
    }
    if(p.road?.p.name)name=p.road.p.name
    for(const g of grounds)if(Math.hypot(p.x-g.x,p.z-g.z)<23)name=g.name
    if(p.label)name=p.label
    const parkingDistance=Math.hypot(p.x-p.bx,p.z-p.bz)
    ride.hidden=!p.mounted&&parkingDistance>=2.5
    $('#ride span').textContent=p.stopping?'Stopping…':p.car?(p.mounted?'Exit car':'Drive car'):p.mounted?'Get off bike':'Ride bike'
    $('#speed').hidden=$('#bar').hidden=!p.mounted
    $('#parked').hidden=p.mounted||!ride.hidden
    $('#parked').textContent=(p.car?'Car · ':'Bike · ')+(parkingDistance>=1000?(parkingDistance/1000).toFixed(1)+' km':Math.round(parkingDistance)+' m')
    $('#street').textContent=name
  }
  return refresh
}
