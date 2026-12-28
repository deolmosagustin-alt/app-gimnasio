// Junta fotos en una hoja: node scripts/hoja.mjs salida.png a.png b.png …
import { chromium } from "playwright"; import { readFileSync } from "fs";
const [sal, ...fs] = process.argv.slice(2), b = await chromium.launch(), p = await b.newPage({ viewport: { width: Math.min(fs.length, 7) * 300, height: 400 } });
await p.setContent(`<body style="margin:0;background:#555;display:flex;flex-wrap:wrap;gap:6px;align-items:flex-start">${fs.map((f) => `<img style="width:290px" src="data:image/png;base64,${readFileSync(f).toString("base64")}">`).join("")}`);
await p.screenshot({ path: sal, fullPage: true }); await b.close();
