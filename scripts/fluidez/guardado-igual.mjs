// Guardar series con dos versiones y comparar TODO lo que queda: el perfil del teléfono, el respaldo, el
// descanso y cuántas veces sonó. node scripts/fluidez/guardado-igual.mjs <dirA> <dirB>  (armadas con armar.mjs)
import{chromium}from"playwright";import{preview}from"vite";
const dirs=process.argv.slice(2),z=ms=>new Promise(r=>setTimeout(r,ms)),b=await chromium.launch(),AHORA=new Date("2026-10-22T18:30:00-03:00");
import{readFileSync}from"node:fs";const D=JSON.parse(readFileSync(".taste-skill/demo-storage.json","utf8"));
const s=(repRange,mas={})=>({repRange,...mas}),h=(date,reps,kg,mas={})=>({date,reps,kg,...mas}),plan=m=>({plannedProgression:m.map(([week,reps,kg])=>({week,reps,kg})),plannedAt:7});
const e=(id,sets,mas={})=>({libId:id,id,name:id,sets,...mas}),S3=[s("8-10"),s("8-10"),s("8-10")],G=["g","g","g"];
const casos={
 "sin historia":{A:[e("press_banca",S3)],escribir:["8","60"],T:G},
 "récord y tope":{A:[e("press_banca",S3)],logs:{press_banca_0:[h("2026-10-15",10,80)],press_banca_1:[h("2026-10-15",9,80)],press_banca_2:[h("2026-10-15",8,80)]},T:G},
 "con plan":{A:[e("press_banca",[s("8-10",plan([[1,8,80],[2,9,80],[3,10,80],[4,8,82.5]])),s("8-10",plan([[1,8,75],[2,9,75],[3,10,75]]))])],logs:{press_banca_0:[h("2026-10-15",8,80,{meta:{kg:80,reps:8},paso:1,planDe:7})]},T:["g","g"]},
 "dos días":{A:[e("press_banca",S3)],B:[e("press_banca",S3)],logs:{press_banca_0:[h("2026-10-12",9,80,{dia:"b"}),h("2026-10-15",8,80,{dia:"a"}),h("2026-10-19",8,80)]},T:G},
 "récord a mano":{A:[e("press_banca",S3)],logs:{press_banca_0:[h("2026-10-15",8,80)],press_banca_0_pr_override:{reps:8,kg:81,manual:true}},T:G},
 "a un lado":{A:[e("curl_concentrado",[s("8-10"),s("8-10")])],settings:{entreLados:{curl_concentrado:30}},logs:{curl_concentrado_0:[h("2026-10-15",5,20,{lados:{i:7,d:5}})]},T:["g","d","g","d"]},
 "peso corporal":{A:[e("dominadas",S3)],logs:{dominadas_0:[h("2026-10-15",8,0)]},T:G},
 "libras":{A:[e("press_banca",S3)],settings:{weightUnit:"lbs"},logs:{press_banca_0:[h("2026-10-15",8,57.5)]},T:G},
 "superserie":{A:[e("press_banca",[s("8-10"),s("8-10")],{supersetNext:true}),e("dominadas",[s("6-10"),s("6-10")])],logs:{press_banca_0:[h("2026-10-15",8,75)],dominadas_0:[h("2026-10-15",8,0)]},T:["g","2g","g","2g"]},
 "corregir":{A:[e("press_banca",S3)],logs:{press_banca_0:[h("2026-10-15",8,80)]},T:["g","corregir","mas","g","g"]},
 "sin sesión":{A:[e("press_banca",S3)],logs:{press_banca_0:[h("2026-10-15",8,80)]},sinSesion:true,T:G},
 "cardio":{A:[e("cinta",[s("20 min")],{cardio:true})],logs:{cinta_0:[{date:"2026-10-15",minutes:20}]},T:["cardio"]},
 "a los apurones":{A:[e("press_banca",S3)],logs:{press_banca_0:[h("2026-10-15",8,80)],press_banca_1:[h("2026-10-15",8,80)]},rapido:true,T:["g","mas","g","g"]}};
const correr=async(url,c)=>{const x=await b.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true,locale:"es-AR",timezoneId:"America/Argentina/Buenos_Aires"}),p=await x.newPage(),err=[];p.on("pageerror",q=>err.push(q.message));await p.route(/googleapis\.com|gstatic/,r=>r.abort());await p.clock.setFixedTime(AHORA);
 const P=JSON.parse(D.gym_profiles_v2),n=Object.keys(P)[0],u=P[n],dia=(label,exercises)=>({label,color:"#14B8A6",exercises});
 u.routines={r:{name:"Prueba",source:"custom",dayOrder:["a","b"],days:{a:dia("Uno",c.A),b:dia("Dos",c.B||[e("sentadilla",[s("8-10")])])},weekSchedule:{0:null,1:"b",2:null,3:null,4:"a",5:null,6:null}}};
 Object.assign(u,{activeRoutineId:"r",logs:c.logs||{},trainingSessions:[],cycleStart:"2026-10-05T15:00:00.000Z",deloadProgress:{},drafts:{},googleUid:null,activeSession:c.sinSesion?null:{dayKey:"a",startedAt:"2026-10-22T21:10:00.000Z"}});
 u.settings={...u.settings,trainingMode:"planned",weightUnit:"kg",autoStartRestTimer:true,restBetweenExercises:true,saltosDePeso:{},entreLados:{},extrasDeHoy:null,descargaManual:null,novedadVista:9999,novedadesVistas:"x",autoShowPrShare:false,...c.settings};
 const L={...D,gym_profiles_v2:JSON.stringify(P),gym_cycle_start_v2:"2026-10-05T15:00:00.000Z",modusfit_guardado_en:AHORA.toISOString()};for(const t of["rutina","progreso"])L["modusfit_recorrido_"+t]="1";
 await p.addInitScript(d=>{if(!sessionStorage.x){sessionStorage.x=1;for(const k in d)localStorage.setItem(k,d[k])}window.__son=0;const A=AudioContext.prototype,o=A.createOscillator;A.createOscillator=function(){window.__son++;return o.call(this)};window.__vib=[];navigator.vibrate=v=>{window.__vib.push(v);return true}},L);
 await p.goto(url);await p.waitForFunction(()=>document.querySelector(".barra-pestanas")&&!document.getElementById("arranque"),null,{timeout:60000});await z(1500);await p.touchscreen.tap(195,300);await z(700);
 const abrir=async i=>{const q=p.locator(".ejercicio").nth(i).locator(".ejercicio-cabecera");if(await q.getAttribute("aria-expanded")!=="true"){await q.click();await z(700)}};await abrir(0);
 const ej=i=>p.locator(".ejercicio").nth(i),yaEscrita=[];
 const paso=async t=>{if(t==="mas"){await ej(0).locator(".giro-frente .foco-ajustes button").nth(1).click();return}if(t==="corregir"){await ej(0).locator(".serie-hecha").first().click();const q=ej(0).getByRole("button",{name:/Editar|Corregir/}).first();if(await q.count())await q.click();return}
  if(t==="cardio"){await ej(0).locator("input").first().fill("22");await ej(0).getByRole("button",{name:"Guardar cardio"}).click();return}
  const i=t==="2g"?1:0;if(i)await abrir(1);if(c.escribir&&t==="g"){const v=ej(i).locator(".giro-frente .foco-visor input");await v.nth(0).fill(c.escribir[0]);await v.nth(1).fill(c.escribir[1])}
  const bot=ej(i).locator(t==="d"?".giro-dorso .foco-guardar":".giro-frente .foco-guardar").first();
  // el dato, apenas termina el toque: antes de que se pinte nada más
  yaEscrita.push(await bot.evaluate(el=>{const n=()=>JSON.stringify(Object.values(JSON.parse(localStorage.gym_profiles_v2))[0].logs);const a=n();el.click();return new Promise(r=>queueMicrotask(()=>r(n()!==a)))}))};
 for(const t of c.T){await paso(t);await z(c.rapido?250:900)}
 await z(2200);const o=await p.evaluate(async()=>{const idb=await new Promise(r=>{const q=indexedDB.open("gym_app_backup_v1");q.onsuccess=()=>{const d=q.result,out={};let f=0;const st=[...d.objectStoreNames];for(const s of st){const g=d.transaction(s).objectStore(s).get("profiles");g.onsuccess=()=>{out[s]=g.result;if(++f===st.length)r(out)}}};q.onerror=()=>r(null)});
  return{perfil:localStorage.gym_profiles_v2,idb:JSON.stringify(idb,(k,v)=>k==="savedAt"?0:v),descanso:localStorage.modusfit_active_rest_timers_v1,son:window.__son,vib:JSON.stringify(window.__vib),texto:document.querySelector("[data-pestana=rutina]").innerText}});
 await x.close();const logs=Object.values(JSON.parse(o.perfil))[0].logs;return{...o,err:err.join(),ya:yaEscrita,n:Object.values(logs).flat().filter(q=>q?.date==="2026-10-22").length,ult:JSON.stringify(Object.entries(logs).find(([k])=>k.endsWith("_0"))?.[1]?.at?.(-1))}};
const sv=[];for(const d of dirs)sv.push((await preview({logLevel:"error",build:{outDir:d},preview:{port:0}})).resolvedUrls.local[0]);
let mal=0;for(const k in casos){try{const[A,B]=await Promise.all(sv.map(u=>correr(u,casos[k])));const dif=["perfil","idb","descanso","son","vib","texto","err"].filter(q=>A[q]!==B[q]);const ok=!dif.length&&A.n>0&&!B.err&&(k==="cardio"||B.ya.some(Boolean));if(!ok)mal++;console.log(ok?"✓":"✗",k,"| hoy",A.n,B.n,"| escrita en el toque",A.ya.join(),"→",B.ya.join(),"| sonó",A.son,B.son,dif.length?"| DISTINTO: "+dif:"",B.err,"|",B.ult);
 if(dif.includes("perfil")){const[x,y]=[A.perfil,B.perfil];let i=0;while(x[i]===y[i])i++;console.log("   A",x.slice(i-80,i+120),"\n   B",y.slice(i-80,i+120))}if(dif.includes("texto")){const x=A.texto.split("\n"),y=B.texto.split("\n");x.forEach((l,i)=>l!==y[i]&&i<400&&console.log("   ",l,"|",y[i]))}}catch(q){mal++;console.log("✗",k,q.message.split("\n")[0])}}
await b.close();console.log(mal?mal+" MAL":"todo igual");process.exit(mal?1:0);
