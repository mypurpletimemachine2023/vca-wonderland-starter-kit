// Density-based clustering on occupied four-meter cells. No player identifiers.
// Weight core points by observed time, not by the browser's rendering rate.
export function clusters(cells,mode='dwell'){
 const pts=Array.from(cells).filter(c=>mode==='dwell'?c.n>0:c.slow>0).sort((a,b)=>a.x-b.x||a.z-b.z)
 const index=new Map(pts.map(p=>[p.x+','+p.z,p]))
 const weight=p=>mode==='dwell'?p.n:p.slow
 const core=mode==='dwell'?20:3
 const near=p=>{
  const list=[]
  for(const dx of [-4,0,4])for(const dz of [-4,0,4]){
   const n=index.get((p.x+dx)+','+(p.z+dz));if(n)list.push(n)
  }
  return list
 }
 const assigned=new Set(),seen=new Set(),out=[]
 const density=list=>list.reduce((n,p)=>n+weight(p),0)
 for(const seed of pts){
  if(seen.has(seed))continue
  seen.add(seed)
  const list=near(seed)
  if(density(list)<core)continue
  const queue=new Set(list),members=[]
  for(const p of queue){
   if(!seen.has(p)){
    seen.add(p)
    const neighbors=near(p)
    if(density(neighbors)>=core)for(const other of neighbors)queue.add(other)
   }
   if(!assigned.has(p)){assigned.add(p);members.push(p)}
  }
  const total=density(members)
  const center=k=>Math.round(members.reduce((v,p)=>v+(p[k]+2)*weight(p),0)/total)||0
  if(total)out.push({x:center('x'),z:center('z'),total,count:members.length})
 }
 return out.sort((a,b)=>b.total-a.total)
}
