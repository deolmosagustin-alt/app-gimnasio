// De toque a pantalla: node cambio.mjs <dirA> [dirB…] [--v=4] [--cpu=4] [--modo=tibia|recien] [--sesion] [--descanso] [--detalle]
import{chromium}from"playwright";import{preview}from"vite";import{perfilPesado}from"./perfil.mjs";
const A=process.argv.slice(2),op=(k,d)=>{const x=A.find(a=>a.startsWith(`--${k}`));return x?x.split("=")[1]??true:d},dirs=A.filter(a=>!a.startsWith("--"));
const V=+op("v",4),CPU=+op("cpu",4),modo=op("modo","tibia"),ses=!!op("sesion",false),desc=!!op("descanso",false);
const sv=[];for(const d of dirs)sv.push(await preview({logLevel:"error",build:{outDir:d},preview:{port:0}}));
const b=await chromium.launch(),z=ms=>new Promise(r=>setTimeout(r,ms)),D=perfilPesado({sesion:ses||desc}),R={};
const RUTA=op("ruta")?op("ruta").split(","):["Progreso","Rutina","Social","Rutinas","Kettle","Rutina","Progreso","Social","Rutina"];
for(let v=0;v<V;v++)for(let q=0;q<dirs.length;q++){const k=(q+v)%dirs.length,dir=dirs[k];
 const c=await b.newContext({viewport:{width:390,height:844},deviceScaleFactor:2.6,isMobile:true,hasTouch:true,locale:"es-AR",colorScheme:"dark"}),p=await c.newPage();
 await p.route(/googleapis\.com|gstatic/,r=>r.abort());
 await p.addInitScript(d=>{for(const k in d)localStorage.setItem(k,d[k]);
  window.__C=0;window.__REACT_DEVTOOLS_GLOBAL_HOOK__={supportsFiber:true,inject(){return 1},onCommitFiberRoot(){window.__C++},onCommitFiberUnmount(){},onPostCommitFiberRoot(){},checkDCE(){}};
  window.__medir=()=>new Promise(fin=>{const o={};let t0=0,ant=0,peor=0,largos=0,barra=0,vis=0;const act=()=>[...document.querySelectorAll(".pestana-guardada")].find(e=>!e.hidden&&!e.classList.contains("precalentando"))?.dataset.pestana,ini=act(),bar=()=>document.querySelector(".barra-pestanas [aria-current],.barra-pestanas [aria-selected=true],.barra-pestanas .activa")?.textContent,b0=bar();
   addEventListener("pointerdown",e=>{t0=ant=e.timeStamp;window.__C=0;const f=t=>{const ahora=performance.now(),g=t-ant;if(ant!==t0||t>t0){peor=Math.max(peor,g);if(g>50)largos+=g}ant=Math.max(ant,t);if(!barra&&bar()!==b0)barra=ahora-t0;if(!vis&&act()!==ini)vis=ahora-t0;if(ahora-t0<1500)requestAnimationFrame(f);else fin({barra:Math.round(barra),vis:Math.round(vis),peor:Math.round(peor),largos:Math.round(largos),dibujos:window.__C})};requestAnimationFrame(f)},{once:true,capture:true})})},D);
 const cdp=await c.newCDPSession(p);await cdp.send("Performance.enable");await cdp.send("Emulation.setCPUThrottlingRate",{rate:CPU});
 const M=async()=>Object.fromEntries((await cdp.send("Performance.getMetrics")).metrics.map(m=>[m.name,m.value]));
 await p.goto(sv[k].resolvedUrls.local[0],{waitUntil:"commit"});await p.waitForFunction(()=>document.querySelector(".barra-pestanas")&&!document.getElementById("arranque"),null,{timeout:90000});
 if(modo==="tibia")await z(14000);if(desc){const nv=()=>p.locator("[data-pestana=rutina] .foco-guardar").evaluateAll(l=>l.findIndex(e=>e.checkVisibility({visibilityProperty:true,opacityProperty:true})&&e.getBoundingClientRect().height>20));let n=await nv();if(n<0){await p.locator("[data-pestana=rutina] .ejercicio button").first().tap();await z(2500);n=await nv()}await p.locator("[data-pestana=rutina] .foco-guardar").nth(n).tap();await z(5000);if(!await p.locator(".dock-reloj").count())throw Error("sin descanso")}
 const vistas={};
 for(const t of RUTA){const caja=await p.evaluate(t=>{const e=[...document.querySelectorAll(".barra-pestanas button")].find(x=>x.textContent.trim()===t);const r=e.getBoundingClientRect();return[r.x+r.width/2,r.y+r.height/2,document.elementFromPoint(r.x+r.width/2,r.y+r.height/2)?.closest(".barra-pestanas")?1:0]},t);
  if(!caja[2]){console.log("tapada",t,await p.evaluate(()=>document.querySelector(".modal-overlay,[role=dialog]")?.innerText?.slice(0,80)));break}
  const m0=await M(),pr=p.evaluate(()=>window.__medir());await z(120);await p.touchscreen.tap(caja[0],caja[1]);const r=await pr,m1=await M(),d=x=>Math.round((m1[x]-m0[x])*1000);
  r.js=d("ScriptDuration");r.est=d("RecalcStyleDuration");r.disp=d("LayoutDuration");const et=t+(vistas[t]?" 2ª":" 1ª");vistas[t]=1;if(t==="Rutina")vistas[t]=1;((R[dir]??={})[et]??=[]).push(r);if(modo==="tibia")await z(300)}
 if(v===0)await p.screenshot({path:`.taste-skill/fluidez-${k}.png`});await c.close()}
const med=l=>{l=[...l].sort((a,b)=>a-b);const n=l.length;return n%2?l[(n-1)/2]:Math.round((l[n/2-1]+l[n/2])/2)};
const K=["barra","vis","peor","largos","js","est","disp","dibujos"];console.log(`cpu ${CPU} ${modo}${ses?" sesión":""}${desc?" descanso":""} v=${V}\n`+["".padEnd(14),...K].join("\t"));
for(const e of[...new Set(dirs.flatMap(d=>Object.keys(R[d]||{})))])for(const d of dirs)console.log((e+" "+(dirs.length>1?d.slice(-5):"")).padEnd(14)+"\t"+K.map(k=>med(R[d][e].map(r=>r[k]))).join("\t"));
if(op("todas",false))for(const e in R[dirs[0]])for(const d of dirs)console.log(e,d.slice(-5),"vis",R[d][e].map(r=>r.vis).sort((a,b)=>a-b).join(" "),"| peor",R[d][e].map(r=>r.peor).sort((a,b)=>a-b).join(" "));await b.close();for(const s of sv)await s.close();process.exit(0);
