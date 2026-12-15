// Usage: node tests/sample-browser.cjs http://127.0.0.1:8998 ../evidence
// Uses real keyboard events and the browser virtual clock for repeatable stills.
const {chromium}=require('playwright');
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const base=process.argv[2]||'http://127.0.0.1:8998',out=process.argv[3];
if(out)fs.mkdirSync(out,{recursive:true});
(async()=>{
 const browser=await chromium.launch(process.env.BROWSER_CHANNEL?{channel:process.env.BROWSER_CHANNEL}:{});
 try{
   const p=await browser.newPage({viewport:{width:1600,height:900}}),errors=[];
   p.on('pageerror',e=>{errors.push(e.message);console.error(e.message)});
   p.on('response',r=>{if(!r.ok())errors.push(r.status()+' '+r.url())});
   const start=new Date('2026-01-01T10:00:00Z');
   await p.clock.install({time:start});
   await p.clock.pauseAt(new Date(+start+60000));
   await p.goto(base.replace(/\/$/,'')+'/sample/index.html');
   const tick=async ms=>{for(let t=0;t<ms;t+=50)await p.clock.fastForward(Math.min(50,ms-t))};
   const shot=async name=>{if(out)await p.screenshot({path:path.join(out,name+'.png')});console.log(name)};
   const key=k=>p.keyboard.press(k);
   const task=()=>p.locator('.task').textContent({timeout:4000});
   await tick(150);
   assert.match(await task(),/Pip/);
   await shot('wide');
   for(const route of ['1','2']){
     await key('e');await tick(450);
     assert.match(await p.locator('.dialogue').innerText(),/Stationmaster/);
     if(route==='1')await shot('dialogue');
     await key(route);await key('e');await tick(250);
     await p.keyboard.down('w');await tick(350);
     if(route==='1')await shot('driving');
     await tick(300);
     if(route==='1')await shot('breaking');
     await tick(2400);await p.keyboard.up('w');
     const dialog=await p.locator('.dialogue').innerText();
     console.log(dialog);
     assert.match(dialog,route==='1'?/bells are ringing/:/Clear all the way/);
     assert.match(dialog,/6 gold notes.*3 breaks/);
     await key('r');await tick(150);
     assert.match(await task(),/Pip/);
   }
   assert.deepEqual(errors,[]);
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
