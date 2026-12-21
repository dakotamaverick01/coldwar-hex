// usage: node shot.js outprefix [page] ; views list
const {chromium}=require('playwright');
(async()=>{const pre=process.argv[2],pg=process.argv[3]||'mission-bridge.html',only=(process.argv[4]||'').split(',').filter(Boolean);
const b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
const p=await b.newPage({viewport:{width:390,height:844},deviceScaleFactor:2,isMobile:true,hasTouch:true});
p.on('pageerror',e=>{console.log('ERR',e.message);process.exit(1)});p.on('console',m=>{if(m.type()==='error')console.log('C',m.text().slice(0,600))});
const t0=Date.now();
await p.route('**/mission-bridge.html*',async r=>{const x=await r.fetch();r.fulfill({response:x,body:(await x.text()).replace('window.__lt.game = {','window.__lt.stage = { NFX, camOnShooter, camOnTarget, placeVis, aimTurret, makeWreck }; window.__lt.game = {')})});
await p.goto('http://localhost:8123/'+pg+'?m='+(process.argv[5]||1)+'&pr=2',{timeout:300000});
await p.waitForFunction(()=>window.__lt&&window.__lt.pause&&window.__lt.game&&window.__lt.stats().frames>2,null,{timeout:300000});
console.log('load',Date.now()-t0);
await p.evaluate(()=>{const L=window.__lt;L.pause();window.__step=async(n,ms)=>{L.resume();const f=L.stats().frames;while(L.stats().frames<f+n)await new Promise(r=>requestAnimationFrame(r));L.pause()}});
const info=await p.evaluate(()=>{const L=window.__lt,o=[];for(const v of L.game.vis.values())o.push([v.u.id,v.u.side,v.u.type||v.u.t||v.u.name,Math.round(v.x),Math.round(v.z)]);return {o,VIL:L.VIL,BZ:L.BZ,s:L.stats()}});
console.log(JSON.stringify(info));
const us=info.o.filter(u=>u[1]==='US');
const V={mid:{dist:60,tx:us[0][3],tz:us[0][4]-20,yaw:1.5},dawn:{dist:46,tx:info.VIL.x,tz:info.VIL.z-2,yaw:0.75},start:null, play:{dist:75,tx:us[0][3],tz:us[0][4]}, close:{dist:26,tx:us[0][3],tz:us[0][4],yaw:1.2}, village:{dist:40,tx:info.VIL.x,tz:info.VIL.z,yaw:1.4}, river:{dist:30,tx:0,tz:info.BZ,yaw:1.05}, tank:{dist:11,tx:us[1][3],tz:us[1][4],yaw:-0.35,pitchOff:0.02}};
for(const k in V){if(only.length&&!only.includes(k))continue;
 await p.evaluate(async v=>{const L=window.__lt;if(v){L.flyTo(v,0.01)}},V[k]); await p.setViewportSize({width:60,height:130}); await p.evaluate(()=>window.__step(26)); await p.setViewportSize({width:390,height:844}); await p.evaluate(()=>window.__step(2));
 await p.screenshot({path:pre+k+'.jpg',type:'jpeg',quality:88,timeout:120000});
 console.log(k,JSON.stringify(await p.evaluate(()=>{const s=window.__lt.stats();return [s.calls,s.tris,Math.round(s.avgMs),window.__lt.cam.dist]})));}

for(const sh of ['shoot','hit']){if(only.length&&!only.includes(sh))continue;
 await p.setViewportSize({width:60,height:130});
 await p.evaluate(async sh=>{const L=window.__lt,T=L.stage,g=L.game,vs=[...g.vis.values()];window.__battle=sh==='hit'?1:0;
  const a=vs.find(v=>v.u.type==='M1');if(!window.__b){window.__b=vs.filter(v=>v.u.type==='T72')[0];const b=window.__b;b.x=a.x+13;b.z=a.z-88;b.forceShow=true;b.group.visible=true;T.placeVis(b);b.yaw=1.4;T.placeVis(b);b.group.visible=true;}
  const b=window.__b;a.sp.visible=false;b.sp.visible=false;b.group.visible=true;
  if(sh==='shoot'){T.aimTurret(a,b.x,b.z);T.camOnShooter(a,b)}else{T.camOnTarget(a,b,.5)}},sh);
 await p.evaluate(()=>window.__step(26));await p.setViewportSize({width:390,height:844});await p.evaluate(()=>window.__step(1));
 await p.evaluate(async sh=>{const L=window.__lt,T=L.stage,g=L.game,b=window.__b,a=[...g.vis.values()].find(v=>v.u.type==='M1'),f=Math.atan2(b.z-a.z,b.x-a.x);b.group.visible=true;
  if(sh==='shoot')T.NFX.muzzle({x:a.x+Math.cos(f)*3.2,y:L.height(a.x,a.z)+1.35,z:a.z+Math.sin(f)*3.2},{x:Math.cos(f),y:0,z:Math.sin(f)},'tank');
  else {T.NFX.impact({x:b.x,y:L.height(b.x,b.z)+1,z:b.z},'kill');}
  await window.__step(sh==='shoot'?1:4)},sh);
 await p.screenshot({path:pre+sh+'.jpg',type:'jpeg',quality:88,timeout:120000});console.log(sh);}
await b.close()})()
