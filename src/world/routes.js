import {X,Z} from '../data/map.js'

export const distance=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z)

// Connect shared OSM vertices only. A bridge crossing a lower road is not
// an intersection. Round projection noise to the nearest millimetre.
export function networkFor(roads,mounted){
  const nodes=new Map(),edges=[]
  function node(x,z){
    const key=Math.round(x*1000)+','+Math.round(z*1000)
    if(!nodes.has(key))nodes.set(key,{x,z,links:[]})
    return nodes.get(key)
  }
  for(const r of roads){
    const {a,b,dx,dz,p,len}=r
    if(p.highway==='construction'||mounted&&['steps','path','footway'].includes(p.highway))continue
    if(Math.max(Math.abs(a),Math.abs(a+dx))>X-1||Math.max(Math.abs(b),Math.abs(b+dz))>Z-1)continue
    const u=node(a,b),v=node(a+dx,b+dz)
    u.links.push([v,len])
    v.links.push([u,len])
    edges.push({r,u,v})
  }
  function snap(pos){
    let best,d2=Infinity
    for(const edge of edges){
      const {a,b,dx,dz,len}=edge.r
      const t=Math.max(0,Math.min(1,((pos.x-a)*dx+(pos.z-b)*dz)/(len*len)))
      const x=a+t*dx,z=b+t*dz,d=(pos.x-x)**2+(pos.z-z)**2
      if(d<d2){best={x,z,edge};d2=d}
    }
    return best
  }
  // Build a shortest-path tree once per pin. Moving onto another road
  // only requires a new projection and following pointers to the goal.
  return target=>{
    const end=snap(target)
    if(!end)return ()=>null
    const cost=new Map(),next=new Map(),queue=[],queued=new Set()
    function relax(node,value,via){
      if(value>=(cost.get(node)??Infinity))return
      cost.set(node,value)
      next.set(node,via)
      if(!queued.has(node)){queue.push(node);queued.add(node)}
    }
    for(const n of [end.edge.u,end.edge.v])relax(n,distance(n,end),end)
    for(let i=0;i<queue.length;i++){
      const n=queue[i]
      queued.delete(n)
      for(const [other,len] of n.links)relax(other,cost.get(n)+len,n)
    }
    return pos=>{
      const start=snap(pos)
      if(!cost.has(start.edge.u))return null
      const points=[start]
      if(start.edge!==end.edge){
        const {u,v}=start.edge
        let n=distance(start,u)+cost.get(u)<distance(start,v)+cost.get(v)?u:v
        while(n!==end){points.push(n);n=next.get(n)}
      }
      points.push(end)
      let length=distance(pos,start)+distance(end,target)
      for(let i=1;i<points.length;i++)length+=distance(points[i-1],points[i])
      return {points,length}
    }
  }
}
