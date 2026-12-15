// Local authoring recipes. Parameters are JSON data, never Three.js objects.
// The origin is the center of the footprint at grade. All dimensions in meters.
const GOLD='#ecac4c', SNOW='#e6f6ff', CLARET='#982443', FIR='#166664'
const GRID=40, ROAD=64
const limit=(n,lo,hi)=>Math.max(lo,Math.min(hi,n))
const lerp=(a,b,t)=>a+(b-a)*t
const tint=['color','Color'], trim=['trim','Trim']
const bevel=['bevel','Bevel',0,.4,.01]
const size=(k,label,lo=.2,hi=20)=>[k,label,lo,hi,.1]
export const definitions={
  box:{name:'Beveled box',defaults:{width:2,height:2,depth:2,bevel:.09,color:CLARET,inset:.2,extrude:0,trim:GOLD},
    fields:[size('width','Width'),size('height','Height'),size('depth','Depth'),bevel,tint,
      ['inset','Face inset',0,.45,.01],['extrude','Front extrusion',0,3,.05],['trim','Face color']]},
  cylinder:{name:'Column',defaults:{radius:1,top:1,height:3,sides:24,color:'#1b8794'},
    fields:[size('radius','Base radius'),size('top','Top radius',0),size('height','Height'),['sides','Sides',3,64,1],tint]},
  arch:{name:'Royal arch',defaults:{width:8,rise:4,thickness:1,depth:1.25,bevel:.09,color:CLARET,trim:GOLD},
    fields:[size('width','Opening',2,24),size('rise','Spring height',1,15),size('thickness','Pillar',.5,3),size('depth','Depth',.5,4),bevel,tint,trim]},
  heart:{name:'Heart medallion',defaults:{width:3,height:2.8,depth:.4,bevel:.08,color:'#e12753',trim:GOLD},
    fields:[size('width','Width'),size('height','Height'),size('depth','Extrude'),bevel,tint,trim]},
  road:{name:'Royal avenue',defaults:{length:32,width:8,bendA:-4,bendB:4,rise:0,bank:0,sidewalk:1.1,color:'#392d4b',trim:GOLD},
    fields:[size('length','Length',6,120),size('width','Lane pair',3,24),
      size('bendA','Entry bend',-30,30),size('bendB','Exit bend',-30,30),
      size('rise','Bridge rise',0,12),['bank','Bank (°)',-18,18,1],size('sidewalk','Sidewalk',.3,4),tint,trim]},
  terrain:{name:'Snowfield',defaults:{size:24,base:.12,seed:37,trees:0,color:SNOW,grass:'#498c73'},
    fields:[size('size','Patch size',4,100),size('base','Base height',0,15),['seed','Seed',0,10000,1],
      ['trees','Scatter firs',0,70,1],['color','Snow'],['grass','Grass']]},
  pine:{name:'Snow fir',defaults:{radius:1.45,height:5,tiers:5,color:FIR,trim:SNOW},
    fields:[size('height','Height',1,22),size('radius','Spread',.3,6),['tiers','Tiers',2,9,1],tint,['trim','Snow']]},
  shop:{name:'Tea shop',defaults:{width:6,height:4,depth:5,color:'#234157',trim:GOLD,awning:CLARET},
    fields:[size('width','Width',4,16),size('height','Wall height',3,10),size('depth','Depth',2,12),tint,trim,['awning','Awning']]}
}

export function normalize(kind,params={}){
  const spec=Object.hasOwn(definitions,kind)&&definitions[kind]
  if(!spec)throw new Error('Unknown shape '+kind)
  const result={...spec.defaults}
  for(const [key,,low,high,step] of spec.fields){
    let value=params[key]
    if(low===undefined){
      if(typeof value==='string'&&/^#[0-9a-f]{6}$/i.test(value))result[key]=value
    }else if(Number.isFinite(value)){
      result[key]=limit(step===1?Math.round(value):value,low,high)
    }
  }
  if(kind==='terrain'){
    result.heights=params.heights||{}
    result.paint=params.paint||{}
  }
  return result
}

const index=(i,j)=>j*(GRID+1)+i
const at=(p,i,j)=>limit(Number(p.heights?.[index(limit(i,0,GRID),limit(j,0,GRID))])||0,-20,20)
function random(i){
  let n=Math.imul(i^(i>>>16),0x45d9f3b)
  n=Math.imul(n^(n>>>16),0x45d9f3b)
  return ((n^(n>>>16))>>>0)/4294967296
}

// One shared diagonal for visible triangles, wheel contact and brush flattening.
function triangle(a,b,c,d,u,v){
  return u+v<=1?a+u*(b-a)+v*(c-a):d+(1-u)*(c-d)+(1-v)*(b-d)
}
function terrainY(p,x,z){
  const u=(x/p.size+.5)*GRID, v=(z/p.size+.5)*GRID
  if(u<0||u>GRID||v<0||v>GRID)return null
  const i=Math.min(GRID-1,Math.floor(u)),j=Math.min(GRID-1,Math.floor(v))
  return p.base+triangle(at(p,i,j),at(p,i+1,j),at(p,i,j+1),at(p,i+1,j+1),u-i,v-j)
}

// A single global t along Z keeps the strip monotone even at high curvature.
function center(p,t){return 3*t*(1-t)*((1-t)*p.bendA+t*p.bendB)}
function elevation(p,t,x){
  const envelope=Math.sin(Math.PI*t)**2
  const slope=Math.tan(p.bank*Math.PI/180)
  // Keep the lower curb at grade when the road sits on the existing city floor.
  return .045+envelope*(p.rise+x*slope+Math.abs(slope)*(p.width/2+p.sidewalk))
}
function roadY(p,x,z){
  const t=z/p.length+.5
  if(t<0||t>1)return null
  const i=Math.min(Math.floor(t*ROAD),ROAD-1),v=t*ROAD-i
  const a=i/ROAD,b=(i+1)/ROAD
  const offset=x-lerp(center(p,a),center(p,b),v)
  const r=p.width/2,edge=r+p.sidewalk
  if(Math.abs(offset)>edge)return null
  const [l,h,curb]=offset<-r?[-edge,-r,.12]:offset>r?[r,edge,.12]:[-r,r,0]
  return curb+triangle(elevation(p,a,l),elevation(p,a,h),elevation(p,b,l),elevation(p,b,h),(offset-l)/(h-l),v)
}
export function sampleGround(kind,params,x,z){
  if(kind!=='terrain'&&kind!=='road')return null
  const p=normalize(kind,params)
  return kind==='terrain'?terrainY(p,x,z):roadY(p,x,z)
}

export function sculpt(params,x,z,mode='raise',radius=2.5,strength=.3){
  const p=normalize('terrain',params)
  if(!Number.isFinite(x+z+radius+strength)||radius<=0||strength<=0)return p
  const centerY=terrainY(p,x,z)
  if(centerY===null)return p
  const heights={...p.heights},paint={...p.paint},step=p.size/GRID
  for(let j=0;j<=GRID;j++)for(let i=0;i<=GRID;i++){
    const dist=Math.hypot((i-GRID/2)*step-x,(j-GRID/2)*step-z)/radius
    if(dist>=1)continue
    const w=(1-dist)**2*(1+2*dist)*limit(strength,0,1)
    const id=index(i,j),y=at(p,i,j)
    let target=y
    switch(mode){
      case 'raise':target=y+1;break
      case 'lower':target=y-1;break
      case 'noise':target=y+random(id+34*p.seed)*2-1;break
      case 'flatten':target=centerY-p.base;break
      case 'smooth':target=(at(p,i+1,j)+at(p,i-1,j)+at(p,i,j+1)+at(p,i,j-1))/4;break
      case 'snow':case 'grass':
        paint[id]=+lerp(p.paint[id]||0,mode==='snow'?0:1,w).toFixed(4)
        if(!paint[id])delete paint[id]
        continue
      default:throw new Error('Unknown brush '+mode)
    }
    heights[id]=+limit(lerp(y,target,w),-20,20).toFixed(4)
    if(!heights[id])delete heights[id]
  }
  return {...p,heights,paint}
}

function ground(T,p,road){
  const vertices=[],uv=[],colors=[],indices=[]
  const v=(x,y,z,c,u,w)=>{
    vertices.push(x,y,z);colors.push(c.r,c.g,c.b);uv.push(u,w)
  }
  const quad=(i,stride)=>indices.push(i,i+stride,i+1,i+1,i+stride,i+stride+1)
  const color=new T.Color(p.color)
  if(road){
    const r=p.width/2,edge=r+p.sidewalk,gold=new T.Color(p.trim)
    function ribbon(l,h,c,y=0,y2=y,dashes=false){
      for(let i=0;i<=ROAD;i++){
        const t=i/ROAD,x=center(p,t),z=(t-.5)*p.length
        if(i<ROAD&&(!dashes||i%4<2))quad(vertices.length/3,2)
        v(x+l,elevation(p,t,l)+y,z,c,0,t)
        v(x+h,elevation(p,t,h)+y2,z,c,1,t)
      }
    }
    ribbon(-r,r,color)
    const curb=new T.Color('#9782a0')
    ribbon(-edge,-r,curb,.12)
    ribbon(r,edge,curb,.12)
    ribbon(-r,-r,curb,.12,0)
    ribbon(r,r,curb,0,.12)
    // Banking varies by segment. Include enough lift to keep decals visible.
    ribbon(-r+.1,-r+.18,gold,.024)
    ribbon(r-.18,r-.1,gold,.024)
    ribbon(-.055,.055,gold,.035,.035,true)
  }else{
    const grass=new T.Color(p.grass),shade=new T.Color()
    for(let j=0;j<=GRID;j++)for(let i=0;i<=GRID;i++){
      const n=index(i,j),u=i/GRID,w=j/GRID
      if(i<GRID&&j<GRID)quad(n,GRID+1)
      shade.copy(color).lerp(grass,limit(p.paint[n]||0,0,1)).multiplyScalar(.97+.06*random(n+p.seed))
      v((u-.5)*p.size,p.base+at(p,i,j),(w-.5)*p.size,shade,u,w)
    }
  }
  const geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.Float32BufferAttribute(vertices,3))
  geo.setAttribute('color',new T.Float32BufferAttribute(colors,3))
  geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
  geo.setIndex(indices);geo.computeVertexNormals()
  return geo
}

// Cylindrical components are instanced by material for the entire brush patch.
function firs(T,p,points,material,group){
  const tiers=p.tiers, stem=[],foliage=[],snow=[]
  const pose=(x,y,z,r,h,angle)=>new T.Matrix4().makeRotationY(angle)
    .scale(new T.Vector3(r,h,r)).setPosition(x,y,z)
  for(const [x,y,z,s,angle] of points){
    const h=p.height*s,r=p.radius*s
    stem.push(pose(x,y+.18*h,z,r*.11,.36*h,angle))
    for(let i=0;i<tiers;i++){
      const u=i/tiers,layer=i===tiers-1?1-u*.68:1-u*.77
      const height=(1-.17-.69*u)*h/(tiers-i)*Math.min(1.95,tiers-i)
      const base=y+h*(.17+.69*u)
      const a=angle+i*1.1
      foliage.push(pose(x,base+.5*height,z,r*layer,height,a))
      snow.push(pose(x,base+.69*height,z,r*layer*.71,height*.64,a))
    }
    group.userData.solids.push({x,z,radius:r*.14,height:h})
  }
  for(const [matrices,color,top] of [[stem,'#634036',.78],[foliage,p.color,0],[snow,p.trim,0]]){
    const mesh=new T.InstancedMesh(new T.CylinderGeometry(top,1,1,10),material(color),matrices.length)
    matrices.forEach((mat,i)=>mesh.setMatrixAt(i,mat))
    group.add(mesh)
  }
}

// Collapse static decorations by material, within this one editable object.
// This keeps the striped awning and panes from issuing one draw per slat.
function mergeDetails(T,group){
  const byMaterial=new Map()
  for(const o of group.children){
    if(!o.isMesh||o.isInstancedMesh)continue
    if(!byMaterial.has(o.material))byMaterial.set(o.material,[])
    byMaterial.get(o.material).push(o)
  }
  for(const [m,parts] of byMaterial){
    if(parts.length===1)continue
    const attributes={position:[],normal:[],uv:[]},indices=[]
    for(const part of parts){
      const offset=attributes.position.length/3
      part.updateMatrix()
      const g=part.geometry.applyMatrix4(part.matrix)
      for(const key of Object.keys(attributes)){
        for(const v of g.attributes[key].array)attributes[key].push(v)
      }
      const n=g.index?.count??g.attributes.position.count
      for(let i=0;i<n;i++)indices.push(offset+(g.index?g.index.getX(i):i))
      part.removeFromParent();g.dispose()
    }
    const geo=new T.BufferGeometry()
    for(const [key,data] of Object.entries(attributes)){
      geo.setAttribute(key,new T.Float32BufferAttribute(data,key==='uv'?2:3))
    }
    geo.setIndex(indices)
    group.add(new T.Mesh(geo,m))
  }
}

export function build(T,kind,params={}){
  const p=normalize(kind,params),group=new T.Group(),materials=new Map()
  group.name=definitions[kind].name
  const solids=group.userData.solids=[]
  function material(color){
    if(!materials.has(color)){
      const luminous=color==='#ffbe68',metal=color===p.trim&&kind!=='pine'
      materials.set(color,new T.MeshStandardMaterial({color,metalness:metal?.46:.04,
        roughness:metal?.32:.72,emissive:luminous?'#ff8932':'#000000',emissiveIntensity:luminous?.9:0}))
    }
    return materials.get(color)
  }
  function add(geo,color,x=0,y=0,z=0){
    const mesh=new T.Mesh(geo,material(color))
    mesh.position.set(x,y,z);group.add(mesh)
    return mesh
  }
  function box(x,y,z,w,h,d,c){
    return add(new T.BoxGeometry(w,h,d),c,x,y,z)
  }
  function collider(x,w,d,height){
    const long=Math.max(w,d),small=Math.min(w,d),radius=small/2
    const count=Math.min(40,Math.ceil(long/small))
    for(let i=0;i<count;i++){
      const t=count===1?0:(long-small)*(i/(count-1)-.5)
      solids.push({x:x+(w>d?t:0),z:w>d?0:t,radius,height})
    }
  }
  function extrude(shape,d,b,c){
    const geo=new T.ExtrudeGeometry(shape,{depth:d-2*b,bevelEnabled:b>0,
      bevelSize:b,bevelThickness:b,bevelSegments:3,curveSegments:20})
    return add(geo,c,0,0,-d/2+b)
  }
  const {width:w,height:h,depth:d,color:c,trim:g}=p
  const shape=new T.Shape()
  if(kind==='terrain'||kind==='road'){
    const groundMat=new T.MeshStandardMaterial({vertexColors:true,roughness:kind==='road'?.31:.91})
    const base=new T.Mesh(ground(T,p,kind==='road'),groundMat)
    base.name='Brush surface';group.add(base)
    if(p.trees){
      const points=[]
      for(let i=0;i<p.trees*12&&points.length<p.trees;i++){
        const rand=j=>random(i*7+j+100000*p.seed+1)
        const x=(rand(0)-.5)*p.size*.9,z=(rand(1)-.5)*p.size*.9,s=.45+rand(2)*.48
        if(points.some(([px,,pz,scale])=>Math.hypot(px-x,pz-z)<(s+scale)*1.35))continue
        points.push([x,terrainY(p,x,z),z,s,rand(3)*6])
      }
      firs(T,definitions.pine.defaults,points,material,group)
    }
  }else if(kind==='pine'){
    firs(T,p,[[0,0,0,1,0]],material,group)
  }else if(kind==='box'){
    const b=Math.min(p.bevel,w*.35,d*.35,h*.35),r=w/2-b
    shape.moveTo(-r,b);shape.lineTo(-r,h-b);shape.lineTo(r,h-b);shape.lineTo(r,b);shape.closePath()
    extrude(shape,d,b,c)
    collider(0,w,d,h)
    if(p.extrude>0){
      const width=(w-2*b)*(1-2*p.inset),height=(h-2*b)*(1-2*p.inset)
      const panel=new T.Shape(),round=Math.min(b,p.extrude*.27,width*.26,height*.26)
      const half=width/2-round,y=(h-height)/2+round
      panel.moveTo(-half,y);panel.lineTo(-half,h-y);panel.lineTo(half,h-y);panel.lineTo(half,y);panel.closePath()
      const face=extrude(panel,p.extrude,round,g)
      face.position.z+=d/2+p.extrude/2
      if(p.extrude>.1){
        const count=solids.length
        collider(0,width,p.extrude,(h+height)/2)
        for(let i=count;i<solids.length;i++)solids[i].z+=d/2+p.extrude/2
      }
    }
  }else if(kind==='cylinder'){
    add(new T.CylinderGeometry(p.top,p.radius,h,p.sides),c,0,h/2)
    solids.push({x:0,z:0,radius:Math.max(p.radius,p.top),height:h})
  }else if(kind==='heart'){
    shape.moveTo(0,.74)
    shape.bezierCurveTo(-.22,1.27,-.94,.85,0,0)
    shape.bezierCurveTo(.94,.85,.22,1.27,0,.74)
    const b=Math.min(p.bevel,d*.4,w*.08,h*.08)
    const mesh=extrude(shape,d,b/Math.max(1,w,h),g)
    const geo=mesh.geometry
    geo.center();geo.computeBoundingBox()
    const size=geo.boundingBox.getSize(new T.Vector3())
    geo.scale(w/size.x,h/size.y,.95*d/size.z)
    mesh.position.set(0,h/2,0)
    const inset=mesh.clone()
    inset.scale.set(.91,.9,1/.95);inset.material=material(c);group.add(inset)
    collider(0,w,d,h)
  }else if(kind==='arch'){
    const r=w/2,R=r+p.thickness,y=p.rise,b=Math.min(p.bevel,p.thickness*.24,d*.32)
    function arc(a,z,t,bevel,color){
      const s=new T.Shape()
      s.moveTo(-z,0);s.lineTo(-z,y);s.absarc(0,y,z,Math.PI,0,true)
      s.lineTo(z,0);s.lineTo(a,0);s.lineTo(a,y);s.absarc(0,y,a,0,Math.PI,false);s.lineTo(-a,0);s.closePath()
      const result=extrude(s,t,bevel,color)
      result.position.y=bevel
    }
    arc(r+b,R-b,d,b,c)
    arc(r+.04,r+.04+p.thickness*.14,d+.065,.018,g)
    arc(R-p.thickness*.24,R-p.thickness*.14,d+.05,.015,g)
    for(const side of [-1,1]){
      const x=side*(r+p.thickness/2)
      for(const base of [.14,y])box(x,base,0,p.thickness+.16,.28,d+.16,g)
      collider(x,p.thickness,d,y+r)
    }
    box(0,y+r+p.thickness*.48,0,p.thickness*.73,p.thickness*.73,d+.2,g).rotation.z=Math.PI/4
  }else if(kind==='shop'){
    box(0,h/2,0,w,h,d,c)
    box(0,h+.08,0,w+.36,.22,d+.36,SNOW)
    box(0,h-.15,0,w+.24,.19,d+.24,g)
    const z=d/2, door=w*.21
    box(0,h*.34,z+.04,door,.68*h,.14,g)
    box(0,h*.33,z+.1,door-.16,.66*h,.1,p.awning)
    for(const s of [-1,1]){
      const x=s*w*.29,a=w*.29
      box(x,.38*h,z+.06,a+.15,.47*h,.14,g)
      box(x,.38*h,z+.15,a,.435*h,.08,'#ffbe68')
      box(x,.38*h,z+.2,.08,.44*h,.05,c)
      box(x,.4*h,z+.2,a,.085,.05,c)
      box(x,.14*h,z+.13,a+.2,.12,.32,SNOW)
    }
    const stripes=11
    for(let i=0;i<stripes;i++)
      box(((i+.5)/stripes-.5)*w,h*.76,z+.46,w/stripes,.13,1.16,i%2?SNOW:p.awning).rotation.x=.31
    collider(0,w,d,h)
  }
  if(kind==='shop'||kind==='arch')mergeDetails(T,group)
  return group
}
