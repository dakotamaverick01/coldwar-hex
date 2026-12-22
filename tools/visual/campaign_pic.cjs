// Campaign pictures: node tools/visual/campaign_pic.cjs <out prefix> <mission> "[{cam:{dist,tx,tz,yaw,pitchOff}, only:1, breach:[[x,z]], put:[['US','M1',x,z,yaw]]}]" (needs python3 -m http.server 8123). Writes 1440x960; shrink to 720x480 for assets/campaign/.
const {chromium}=require('playwright');const [,,out,m,js,hidden]=process.argv;const cfg=eval('('+js+')');
(async()=>{const b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
const p=await b.newPage({viewport:{width:720,height:480},deviceScaleFactor:2});p.on('pageerror',e=>console.log('ERR',e.message));
await p.route('**/mission-bridge.html*',async r=>{const x=await r.fetch();r.fulfill({response:x,body:(await x.text()).replace('window.__lt = { U,','window.__sc=scene;window.__lt = { U,').replace('window.__lt.game = {','window.__breach=typeof breachFence!=="undefined"?breachFence:null; window.__lt.game = {')})});
await p.goto('http://localhost:8123/mission-bridge.html?pr=2&d=normal&m='+m,{timeout:60000});
await p.waitForFunction(()=>window.__lt&&__lt.pause&&__lt.game&&__lt.game.vis.size&&__lt.stats().frames>1,null,{timeout:90000});
await p.addStyleTag({content:'body *:not(canvas):not(:has(canvas)){visibility:hidden!important}'});
await p.evaluate(()=>{const L=__lt;L.pause();window.__step=async n=>{L.resume();const f=L.stats().frames;while(L.stats().frames<f+n)await new Promise(r=>requestAnimationFrame(r));L.pause()}});
for(let k=0;k<cfg.length;k++){const c=cfg[k];
await p.setViewportSize({width:72,height:48});
await p.evaluate(async c=>{const L=__lt,g=L.game;L.setGrid(false);__sc.traverse(o=>{if(o.renderOrder===5||o.renderOrder===2||o.renderOrder===6)Object.defineProperty(o,'visible',{configurable:true,get:()=>false,set(){}})});
 for(const [x,z] of c.breach||[])__breach(x,z);
 const used=new Set();window.__fix=()=>{for(const v of g.vis.values()){v.sp.visible=false;if(v.ghost)v.ghost.visible=false}
 used.clear();for(const [side,ty,x,z,yaw] of c.put||[]){const v=[...g.vis.values()].find(v=>v.u.side===side&&v.u.type===ty&&!used.has(v));if(!v){console.log('none',ty);continue}used.add(v);v.u.dug=false;v.forceShow=true;v.x=x;v.z=z;v.yaw=yaw;v.path=null;v.group.visible=true;L.stage.placeVis(v);v.group.visible=true}
 if(c.only)for(const v of g.vis.values())if(!used.has(v))v.group.visible=false};
 __fix();L.flyTo(c.cam,0.01);await __step(26);__fix()},c);
await p.setViewportSize({width:720,height:480});await p.evaluate(async()=>{__fix();await __step(1);__fix();await __step(1)});
await p.screenshot({path:`${out}_${k}.png`,timeout:60000});console.log(k)}
await b.close()})()
