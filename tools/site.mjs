import { createServer } from 'node:http'
import { readFileSync, statSync, cpSync, mkdirSync, readdirSync, lstatSync } from 'node:fs'
import { extname, resolve, sep, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const project = fileURLToPath(new URL('../', import.meta.url))
const mode = process.argv[2]
const out = resolve(project, 'dist')
const files = ['creator','sample','game','vendor','docs','index.html','LICENSE','ASSET_LICENSES.md','THIRD_PARTY_NOTICES.md']
if (mode === 'build') {
  // Never publish a working directory or its Git history as a static site.
  function copy(src, dst) {
    const stat = lstatSync(src)
    if (stat.isSymbolicLink()) throw Error('Symlink in package: ' + src)
    if (stat.isDirectory()) {
      mkdirSync(dst, { recursive:true })
      for (const name of readdirSync(src)) {
        if (name.startsWith('.') || /\.vca\.json$|\.log$|\.test\.mjs$/.test(name)) continue
        copy(join(src,name),join(dst,name))
      }
    } else cpSync(src, dst)
  }
  mkdirSync(out,{recursive:true})
  for (const name of files) copy(join(project,name),join(out,name))
  console.log('Static workshop ready in dist/')
} else {
  const root = mode === 'preview' ? out : resolve(project)
  const port = Number(process.env.PORT || 4173)
  const types = {'.html':'text/html; charset=utf-8','.css':'text/css','.js':'text/javascript','.mjs':'text/javascript','.glb':'model/gltf-binary','.svg':'image/svg+xml','.png':'image/png','.jpg':'image/jpeg','.webp':'image/webp','.pdf':'application/pdf','.json':'application/json'}
  createServer((req,res)=>{
    try {
      const path = decodeURIComponent(new URL(req.url,'http://localhost').pathname).slice(1)
      if (path.includes(':') || path.includes('\\') || path.split('/').some(v=>v.startsWith('.')) || (path && !files.includes(path.split('/')[0]))) throw Error()
      let file = resolve(root,path || 'index.html')
      if (!file.startsWith(root + sep)) throw Error()
      if (statSync(file).isDirectory()) {
        if (!path.endsWith('/')) { res.writeHead(302,{Location:'/'+path+'/'}); res.end();return }
        file=join(file,'index.html')
      }
      const body=readFileSync(file)
      res.writeHead(200,{'Content-Type':types[extname(file)]||'application/octet-stream','X-Content-Type-Options':'nosniff','Cache-Control':'no-cache'})
      res.end(body)
    } catch { res.writeHead(404);res.end('Not found') }
  }).listen(port,'127.0.0.1',()=>console.log('Open http://127.0.0.1:'+port+'/'))
}
