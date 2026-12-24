// Cerrar la app, taparla o cambiar de pestaña justo después del ✓: la serie tiene que estar al volver.
// node scripts/fluidez/cerrar-tras-guardar.mjs <dir>  (procesador 4 veces más lento, toques de verdad)
import{chromium}from"playwright";import{preview}from"vite";import{perfilPesado}from"./perfil.mjs";
const z=ms=>new Promise(r=>setTimeout(r,ms)),b=await chromium.launch(),s=await preview({logLevel:"error",build:{outDir:process.argv[2]},preview:{port:0}}),url=s.resolvedUrls.local[0];let mal=0;
const cuenta=p=>p.evaluate(()=>{const d=new Date(),h=`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,"0")}-${String(d.getDate()).padStart(2,"0")}`;return Object.values(Object.values(JSON.parse(localStorage.gym_profiles_v2))[0].logs).flat().filter(x=>x?.date===h).length});
const respaldo=p=>p.evaluate(()=>new Promise(r=>{const q=indexedDB.open("gym_app_backup_v1");q.onsuccess=()=>{const d=q.result,t=[...d.objectStoreNames][0],g=d.transaction(t).objectStore(t).get("profiles");g.onsuccess=()=>{const v=g.result?.value??g.result?.data??g.result;const x=JSON.stringify(v)||"";const f=new Date(),h=`${f.getFullYear()}-${String(f.getMonth()+1).padStart(2,"0")}-${String(f.getDate()).padStart(2,"0")}`;r((x.match(new RegExp(`"date":"${h}","reps"`,"g"))||[]).length)}};q.onerror=()=>r(-1)}));
const lista=p=>p.waitForFunction(()=>document.querySelector(".barra-pestanas")&&!document.getElementById("arranque"),null,{timeout:90000});
const casos={"cerrar en el mismo toque":["cerrar",0],"cerrar a los 30 ms":["cerrar",30],"cerrar a los 150 ms":["cerrar",150],"matar la página":["matar",0],"taparla en el toque":["tapar",0],"cambiar de pestaña a los 0 ms":["pestana",0],"cambiar de pestaña a los 60 ms":["pestana",60]};
for(const k in casos){if(process.argv[3]&&!k.includes(process.argv[3]))continue;const[que,ms]=casos[k],c=await b.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true}),p=await c.newPage();await p.route(/googleapis\.com|gstatic/,r=>r.abort());
 await p.addInitScript(d=>{if(!localStorage.gym_profiles_v2)for(const k in d)localStorage.setItem(k,d[k])},perfilPesado({sesion:true}));await p.goto(url);await lista(p);await z(2500);
 const g=()=>p.locator("[data-pestana=rutina] .giro-frente .foco-guardar").evaluateAll(l=>{const e=l.find(e=>e.checkVisibility()&&e.getBoundingClientRect().height>20);if(!e)return null;e.scrollIntoView({block:"center"});const r=e.getBoundingClientRect();return[r.x+r.width/2,r.y+r.height/2]});
 if(!await g()){await p.locator("[data-pestana=rutina] .ejercicio button").first().tap();await z(1200)}await g();await z(400);const xy=await g(),t=await p.locator(".barra-pestanas button").filter({hasText:/^Social$/}).boundingBox(),antes=await cuenta(p);
 const q=await c.newCDPSession(p);await q.send("Emulation.setCPUThrottlingRate",{rate:4});const toque=(x,y)=>Promise.all([q.send("Input.dispatchTouchEvent",{type:"touchStart",touchPoints:[{x,y}]}),q.send("Input.dispatchTouchEvent",{type:"touchEnd",touchPoints:[]})]);
 let extra="";
 if(que==="tapar"){await p.evaluate(()=>document.addEventListener("click",()=>queueMicrotask(()=>{Object.defineProperty(document,"visibilityState",{value:"hidden",configurable:true});document.dispatchEvent(new Event("visibilitychange",{bubbles:true}))}),{once:true}))}
 await toque(...xy);await z(ms);let v=p;
 if(que==="pestana"){await toque(t.x+t.width/2,t.y+t.height/2);await z(2500);extra=" | quedó en "+await p.evaluate(()=>document.querySelector(".pestana-guardada:not([hidden]):not(.precalentando)")?.dataset.pestana)}
 else if(que==="tapar"){await z(60);const r=await respaldo(p);extra=" | respaldo "+r}
 if(que==="matar"){q.send("Page.crash").catch(()=>{});await z(800)}
 else await p.close();
 v=await c.newPage();await v.route(/googleapis\.com|gstatic/,r=>r.abort());await v.goto(url);await lista(v);await z(1200);const d=await cuenta(v);const ok=d===antes+1;if(!ok)mal++;console.log(ok?"✓":"✗",k,`| ${antes} → ${d}`+extra);await c.close()}
await b.close();console.log(mal?mal+" MAL":"todas quedaron");process.exit(mal?1:0);
