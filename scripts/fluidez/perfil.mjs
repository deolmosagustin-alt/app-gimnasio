// Un perfil cargado de verdad: el de muestra, corrido a hoy y con año y medio de historial.
import{readFileSync}from"fs";
export function perfilPesado({semanas=78,sesion=false,claro=false}={}){
 const D=JSON.parse(readFileSync(".taste-skill/demo-storage.json","utf8"));
 const dia=(s,n)=>{const d=new Date(s+"T12:00:00Z");d.setUTCDate(d.getUTCDate()+n);return d.toISOString().slice(0,10)};
 const hoy=new Date(),h=`${hoy.getFullYear()}-${String(hoy.getMonth()+1).padStart(2,"0")}-${String(hoy.getDate()).padStart(2,"0")}`;
 const corre=Math.floor((Date.parse(h)-Date.parse("2026-10-22"))/864e5/7)*7;
 const S=t=>t.replace(/20\d\d-\d\d-\d\d(?=["T])/g,x=>dia(x,corre));
 for(const k in D)if(/^gym_(profiles|cycle)/.test(k))D[k]=S(D[k]);
 const P=JSON.parse(D.gym_profiles_v2),n=Object.keys(P)[0],p=P[n];
 for(const k in p.logs){const l=p.logs[k];if(!Array.isArray(l)||!l.length)continue;const ult=l.slice(-2),o=[];for(let w=semanas;w>=6;w--)for(const e of ult)o.push({...e,date:dia(e.date,-7*w),kg:e.kg?Math.max(2.5,Math.round((e.kg*(1-.004*w))/2.5)*2.5):0,reps:Math.max(3,(e.reps||8)-(w%3))});p.logs[k]=[...o,...l]}
 const ses=p.trainingSessions,ref=ses.slice(-4),o=[];for(let w=semanas;w>=6;w--)for(const s of ref)o.push(JSON.parse(JSON.stringify(s).replace(/20\d\d-\d\d-\d\d(?=["T])/g,x=>dia(x,-7*w))));p.trainingSessions=[...o,...ses];
 for(const k in p.measurements||{}){const l=p.measurements[k];if(!l?.length)continue;const a=[];for(let w=semanas;w>=7;w--)a.push({date:dia(l[0].date,-7*(w-6)),value:l[0].value+w*.05});p.measurements[k]=[...a,...l]}
 p.settings={...p.settings,theme:claro?"light":p.settings.theme,novedadVista:9999,novedadesVistas:"x",tuAnioVisto:2030,autoShowPrShare:false};p.lastSeenMonthRecap="2030-01";p.lastSeenYearRecap="2030";p.lastSeenCycleNumber=999;p.welcomeSeen=true;
 if(sesion){const r=p.routines?.[p.activeRoutineId]?.days||{};p.activeSession={dayKey:Object.keys(r)[0]||"push",startedAt:new Date(Date.now()-12e5).toISOString()}}
 D.gym_profiles_v2=JSON.stringify(P);D.modusfit_guardado_en=new Date().toISOString();D.modusfit_precalentar="1";D.modusfit_demo_normas="1";
 for(const t of["rutina","progreso","social","rutinas","entrenador_ia","perfil"])D["modusfit_recorrido_"+t]="1";
 for(let a=2020;a<2028;a++)D[`modusfit_tu_anio_${a}_${n}`]="1";D[`modusfit_ciclo_resumen_${n}`]="999";
 return D}
if(process.argv[1]?.endsWith("perfil.mjs"))console.log(perfilPesado().gym_profiles_v2.length);
