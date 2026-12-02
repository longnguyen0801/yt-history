// Renders MapLab stills (shots × frames) as PNG with one browser.
// usage: npx remotion bundle src/index.ts --out-dir <bundle>; node scripts/maplab-stills.mjs <bundle> <outDir> p1,p2,p3,p4 30,150,290 1
import { openBrowser, selectComposition, renderStill } from "@remotion/renderer";
import fs from "fs";
const [bundle, outDir, shots, framesS, scaleS] = process.argv.slice(2);
fs.mkdirSync(outDir, { recursive: true });
const browser = await openBrowser("chrome");
for (const shot of shots.split(",")) {
  const props = { shot };
  const comp = await selectComposition({ serveUrl: bundle, id: "MapLab", inputProps: props, puppeteerInstance: browser });
  for (const f of framesS.split(",").map(Number)) {
    const t0 = Date.now();
    await renderStill({ composition: comp, serveUrl: bundle, frame: f, output: `${outDir}/${shot}_f${String(f).padStart(3, "0")}.png`, imageFormat: "png", scale: Number(scaleS || 1), inputProps: props, puppeteerInstance: browser });
    console.log(shot, f, Date.now() - t0, "ms");
  }
}
await browser.close({ silent: true });
