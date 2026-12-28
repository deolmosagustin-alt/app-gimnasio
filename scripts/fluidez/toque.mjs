// Del toque a la pestaña a la vista (ms) y el peor cuadro después, intercalando versiones. node toque.mjs <dirA> [dirB] [--cpu=4] [--v=2] [--sin-sesion]
import{chromium}from"playwright";import{preview}from"vite";import{perfilPesado}from"./perfil.mjs";
const A=process.argv.slice(2),op=(k,d)=>+(A.find(a=>a.startsWith(`--${k}=`))?.split("=")[1]??d),dirs=A.filter(a=>!a.startsWith("--")),CPU=op("cpu",4),V=op("v",2),z=ms=>new Promise(r=>setTimeout(r,ms)),b=await chromium.launch(),R={};
const med=a=>[...a].sort((x,y)=>x-y)[a.length>>1];
for(const d of dirs){const s=await preview({logLevel:"error",build:{outDir:d},preview:{port:0}});
 const c=await b.newContext({viewport:{width:390,height:844},deviceScaleFactor:2.6,isMobile:true,hasTouch:true,locale:"es-AR",colorScheme:"dark"}),p=await c.newPage();p.on("pageerror",e=>console.log("ERROR",e.message));await p.route(/googleapis\.com|gstatic/,r=>r.abort());
 await p.addInitScript(d=>{for(const k in d)localStorage.setItem(k,d[k])},perfilPesado({sesion:!A.includes("--sin-sesion")}));await p.goto(s.resolvedUrls.local[0]);await p.waitForFunction(()=>document.querySelector(".barra-pestanas")&&!document.getElementById("arranque"),null,{timeout:90000});await z(2500);
 await p.evaluate(()=>{window.__m=async nombre=>{const t0=performance.timeOrigin&&window.__t0,cs=[];let vis=0,ant=performance.now();while(performance.now()-t0<750){await new Promise(r=>requestAnimationFrame(r));const h=performance.now();cs.push(h-ant);ant=h;if(!vis&&!document.querySelector(`.pestana-guardada[data-pestana="${nombre}"]`)?.hidden&&document.querySelector(`.pestana-guardada[data-pestana="${nombre}"]`)){await new Promise(r=>{const m=new MessageChannel;m.port1.onmessage=r;m.port2.postMessage(0)});vis=performance.now()-t0}}return[vis,Math.max(...cs)]};addEventListener("pointerdown",()=>{window.__t0=performance.now()},true)});
 const xy=await p.evaluate(()=>Object.fromEntries([...document.querySelectorAll(".barra-pestanas button")].map(b=>{const r=b.getBoundingClientRect();return[b.textContent.trim(),[r.x+r.width/2,r.y+r.height/2]]}))),q=await c.newCDPSession(p);await q.send("Emulation.setCPUThrottlingRate",{rate:CPU});
 const N={Progreso:"progreso",Social:"social",Rutinas:"rutinas",Kettle:"entrenador_ia",Rutina:"rutina"};
 for(let v=0;v<=V;v++)for(const t in N){await p.touchscreen.tap(...xy[t]);const[a,m]=await p.evaluate(n=>window.__m(n),N[t]);const k=(v?"vuelta ":"primera ")+t;((R[k]??={})[d]??=[]).push([a,m]);await z(t==="Progreso"&&!v?900:250)}
 await c.close();s.httpServer.close()}
for(const k in R)console.log(k.padEnd(18),dirs.map(d=>{const x=R[k][d];return`${d}: a la vista ${Math.round(med(x.map(y=>y[0])))} ms, peor cuadro ${Math.round(med(x.map(y=>y[1])))}`}).join("   |   "));
await b.close();process.exit(0);
