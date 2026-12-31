import {sx,project} from '../data/map.js'

export function heightEditor(nav,world,field,apply){
  const {p}=nav,{config}=field
  const panel=document.createElement('div')
  panel.id='heightEditor';panel.hidden=true
  panel.innerHTML='<b>Elevation</b><output></output><div>− / + &nbsp; Adjust 0.5 m &nbsp; · &nbsp; [ ] Ramp ±10 m</div><div>Shift − / + &nbsp; Local deck height</div><div>U Undo &nbsp; · &nbsp; P Export &nbsp; · &nbsp; H Close</div>'
  document.body.append(panel)
  const output=panel.querySelector('output'),history=[]
  const coords=()=>({lat:+(25.7-p.z/110540).toFixed(7),lon:+(85.18+p.x/sx).toFixed(7)})
  function read(){
    if(panel.hidden)return
    const {lat,lon}=coords(),b=field.crossing(p.x,p.z,0)
    output.textContent=lat+'° N   '+lon+'° E\nSurface '+p.y.toFixed(2)+' m   '+(b?.span?'Deck '+config.bridge.height+' m':'Ground '+field.ground(p.x,p.z).toFixed(2)+' m')+'\nRamps '+config.bridge.ramp+' m'
  }
  function update(){
    field.rebuild()
    apply()
    const tile=world.sample(p.x,p.z,.24)
    if(tile)p.y=tile.y
    p.by=world.sample(p.bx,p.bz,.24)?.y??p.by
    p.reliefVersion=(p.reliefVersion||0)+1
    read()
  }
  window.addEventListener('keydown',e=>{
    if(p.paused||p.aerial||e.metaKey||e.ctrlKey||e.altKey||e.repeat)return
    if(e.code==='KeyH'){panel.hidden=!panel.hidden;read();return}
    if(panel.hidden)return
    if(e.code==='KeyP'){
      const a=document.createElement('a')
      a.href=URL.createObjectURL(new Blob([JSON.stringify(config,null,2)],{type:'application/json'}))
      a.download='elevation.json';a.click()
      setTimeout(()=>URL.revokeObjectURL(a.href),5000)
      return
    }
    if(e.code==='KeyU'){
      if(history.length){Object.assign(config,history.pop());update()}
      return
    }
    const dir={Minus:-1,Equal:1,NumpadSubtract:-1,NumpadAdd:1,BracketLeft:-1,BracketRight:1}[e.code]
    if(!dir)return
    e.preventDefault()
    history.push(structuredClone(config))
    const b=field.crossing(p.x,p.z,0)
    if(e.code.startsWith('Bracket'))config.bridge.ramp=Math.min(300,Math.max(50,config.bridge.ramp+dir*10))
    else if(b?.span&&e.shiftKey){
      const points=config.deckPoints??=[]
      const near=points.find(q=>Math.abs(b.span.local(...project([q.lon,q.lat]))[0]-b.t)<6)
      if(near)near.offset+=dir*.5
      else points.push({...coords(),offset:dir*.5,radius:55})
    }
    else if(b?.span)config.bridge.height=Math.max(3,config.bridge.height+dir*.5)
    else{
      const near=config.points.find(q=>{
        const [x,z]=project([q.lon,q.lat])
        return Math.hypot(x-p.x,z-p.z)<6
      })
      if(near)near.height+=dir*.5
      else config.points.push({...coords(),height:+field.ground(p.x,p.z).toFixed(2)+dir*.5})
    }
    update()
  })
  return read
}
