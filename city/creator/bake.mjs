import {readFileSync,writeFileSync} from 'node:fs'
import {transformSource} from './adapter.mjs'
import {transform} from './bridge.mjs'
const read=name=>readFileSync(new URL('../'+name,import.meta.url),'utf8')
const save=(name,src)=>writeFileSync(new URL(name,import.meta.url),src)
const imports={three:'./vendor/three.module.min.js'}
for(const name of ['wonderland-mission01-game','ult-kingdom','ult-damage','wonderland-night','handling','player-controller']){
 const file=name+'.mjs'
 let src=read(file)
 try{src=transformSource(file,src)}catch(e){console.warn(e.message)}
 src=transform(file,src).replaceAll(/((?:from\s*|import\s*\(?\s*)['"])\.\//g,'$1../').replaceAll("from '../runtime.mjs'","from './runtime.mjs'")
 src=src.replace(/(['"])\.\.\/(handling|player-controller|ult-damage|ult-kingdom|wonderland-night)\.mjs(?:\?[^'"]*)?\1/g,"'./$2.mjs'")
 save(file,src)
 imports['./'+file]='./creator/'+file
}
save('scene.html',read('index.html').replace(/<base href="[^"]+">/,'<base href="../">').replace(/<script type="importmap">.*?<\/script>/,'<script type="importmap">'+JSON.stringify({imports})+'</script>').replaceAll(/(?:\.\/)?wonderland-mission01-game\.mjs\?v=ultimatum-02/g,'./creator/wonderland-mission01-game.mjs'))
