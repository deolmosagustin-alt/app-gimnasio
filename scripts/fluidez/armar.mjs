// Un armado igual al publicado pero con los amigos de muestra (Social no lee la nube). node armar.mjs <salida> [--perfil]
import{build}from"vite";const[dir,...o]=process.argv.slice(2);
await build({logLevel:"error",build:{outDir:dir,emptyOutDir:true,...(o.includes("--perfil")?{minify:false}:{})},plugins:[{name:"demo",enforce:"pre",transform(c,id){if(/src[\\/]social\.js$/.test(id))return c.replaceAll("import.meta.env.DEV","true")}}]});
