import * as T from 'three'

// Cross sections traced in source pixel space, with estimated depth in metres.
// Project paint onto the front half of each rounded section. Back faces use
// the same contour with a solid finish for views from the prayer hall.
function carving(root,material,sections,cx,bottom,x,y,z,sx,sy,back){
  const n=24
  const [width,height]=material.userData.traceSize
  for(const sign of [1,-1]){
    const xyz=[],uv=[],index=[]
    for(const [v,l,r,depth,offset=0,sourceV=v] of sections){
      for(let j=0;j<=n;j++){
        const a=Math.PI*(j/n-.5),u=(l+r+(r-l)*Math.sin(a))*.5
        const i=xyz.length/3
        xyz.push(x+(u-cx)*sx,y+(bottom-v)*sy,z+offset+sign*depth*Math.cos(a))
        uv.push(u/width,1-sourceV/height)
        if(j&&i>n)index.push(i-n-2,i-1,i-n-1,i-n-1,i-1,i)
      }
    }
    const g=new T.BufferGeometry()
    g.setAttribute('position',new T.Float32BufferAttribute(xyz,3))
    g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
    g.setIndex(sign>0?index:index.reverse())
    g.computeVertexNormals()
    const mesh=new T.Mesh(g,sign>0?material:back)
    mesh.castShadow=mesh.receiveShadow=true
    root.add(mesh)
  }
}

export function sculptures({root,images,ball,drum,box,cone,put}){
  const gold=0xffca66,blue=0x525296,ochre=0xce792a
  const finish=color=>new T.MeshStandardMaterial({color,roughness:.76})
  const skin=finish(blue),cloth=finish(ochre),sandstone=finish(0xc89773)
  function guardian(side,x,y,z,k){
    const left=side<0
    const profile=left?
      [[255,142,148],[262,139,152],[274,139,153],[278,122,167],[286,123,169],[296,125,164],[308,127,160],[322,129,159],[335,131,159]]:
      [[160,236,241],[165,233,244],[173,233,245],[176,223,253],[182,224,254],[190,226,251],[196,228,248],[205,229,248],[210,229,248]]
    // Use the next tier on the right to avoid the cable crossing the first.
    const scale=left?1:1.56
    carving(root,images.gate,profile.map(([v,l,r])=>[v,l,r,(r-l)*.004*k*scale]),left?145:238,left?335:210,x,y-.94*k,z,.019*k*scale,.024*k*scale,sandstone)
    for(const s of [-1,1]){
      ball(gold,x+s*.14*k,y-.91*k,z+.09*k,.095*k,.055*k,.13*k)
      drum(gold,x+s*.135*k,y-.67*k,z+.05*k,.083*k,.032*k)
    }
    cone(gold,x,y+.952*k,z,.064*k,.13*k)
  }
  function garuda(z){
    // Coordinates from the supplied 399 x 501 frontal photograph.
    const sculpt=(rows,offset=0,back=skin)=>carving(root,images.garuda,rows,206,482,0,.96,z+offset,.009,.00895,back)
    const mirror=rows=>rows.map(([v,l,r,...rest])=>[v,412-r,412-l,...rest])
    sculpt([[118,204,214,.04],[126,194,226,.131],[140,193,226,.158],[152,195,225,.148],[165,201,219,.103],[174,200,218,.093],[184,195,222,.116],[194,168,242,.171],[218,169,241,.229],[252,175,233,.171],[272,174,234,.205],[289,169,239,.215]])
    sculpt([[280,173,236,.213],[288,169,240,.234],[315,171,238,.232],[354,174,234,.217],[383,176,231,.206],[416,178,227,.186],[454,179,224,.155],[469,179,221,.155]],0,cloth)
    sculpt([[72,209,212,.012],[87,205,217,.052],[101,201,221,.103],[118,195,225,.141],[126,194,226,.149]],0,cloth)
    for(const s of [-1,1]){
      const side=(rows,...args)=>sculpt(s===1?mirror(rows):rows,...args)
      side([[177,160,174,.044],[182,149,179,.092],[196,143,178,.135],[225,140,173,.131],[244,145,174,.106],[274,158,174,.07],[300,168,172,.024]],-.15,finish(0x534c46))
      side([[198,162,178,.054],[214,159,175,.084],[239,156,171,.083],[252,154,169,.071],[262,155,167,.051]],.06)
      side([[232,184,192,.035],[240,171,195,.064],[250,157,183,.068],[260,155,165,.042]],.221)
      side([[198,205,206,.009],[206,201,206,.029],[230,199,206,.043],[239,194,206,.055],[246,191,204,.037]],.268)
      const X=s*.108-.038
      ball(0xb67857,X,1.04,z+.067,.102,.074,.183)
      for(let i=0;i<5;i++)ball(0xc28563,X+s*(i-2)*.035,1.008,z+.226-i*.009,.021,.037,.044)
      drum(gold,X,1.114,z,.098,.024)
      ball(blue,s*.235,3.23,z,.12,.235,.134,s*.285)
      ball(blue,s*.233,3.047,z+.155,.118,.074,.125,s*.17)
      for(let i=0;i<6;i++){
        const x=s*(.276+i*.048)
        ball(i%2?0xae8955:0x514d48,x,3.118+i*.025,z-.215,.062,.458-i*.028,.064,-s*.247)
      }
      ball(gold,s*.147+.031,3.89,z+.033,.024,.047,.024)
      ball(0x413149,s*.129+.031,3.807,z-.026,.053,.14,.09)
    }
    for(let j=0;j<6;j++)drum(gold,.04,4.16+j*.078,z,.148-j*.023,.012)
    for(let i=-8;i<=8;i++)ball(gold,i*.016,2.949+i*i*.0013,z+.198-i*i*.0009,.012)
    for(let i=-2;i<=2;i++)box([0x733335,0xe98a34,gold,0xce5825,0x637634][i+2],0,.65+i*.101,z,1.185-.04*Math.abs(i),.052,1.185-.04*Math.abs(i))
    // Octagonal parasol, suspended above the crown.
    for(let i=0;i<8;i++){
      const a=i*Math.PI/4
      put('sector',i%2?0x652e2b:0xb29b87,0,5.14,z,1,.33,1,0,a)
      put('box',0x98392c,.933*Math.sin(a),4.992,z+.933*Math.cos(a),.776,.129,.053,0,a)
      put('box',0x843729,.489*Math.sin(a+.393),5.117,z+.489*Math.cos(a+.393),.027,.031,1.071,.319,a+.393,0)
    }
    drum(0x943b32,0,5.1,z,.147,.161)
  }
  return {guardian,garuda}
}
