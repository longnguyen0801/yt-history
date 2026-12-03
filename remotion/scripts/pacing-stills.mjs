// Renders a list of frames of one composition as small JPEG stills with one browser (pacing gate, SKILL battle-3d).
// usage: node scripts/pacing-stills.mjs <bundleDir> <compId> <outDir> <propsJSON> <frame,frame,...>
import { openBrowser, selectComposition, renderStill } from "@remotion/renderer";
import fs from "fs";
const [bundle, id, outDir, propsJ, framesS] = process.argv.slice(2);
const props = JSON.parse(propsJ || "{}");
fs.mkdirSync(outDir, { recursive: true });
const browser = await openBrowser("chrome", { chromiumOptions: { gl: "angle" } });
const comp = await selectComposition({ serveUrl: bundle, id, inputProps: props, puppeteerInstance: browser, chromiumOptions: { gl: "angle" } });
for (const f of framesS.split(",").map(Number)) {
  const t0 = Date.now();
  await renderStill({ composition: comp, serveUrl: bundle, frame: f, output: `${outDir}/f${String(f).padStart(5, "0")}.jpeg`, imageFormat: "jpeg", scale: 1/3, inputProps: props, puppeteerInstance: browser, chromiumOptions: { gl: "angle" } });
  console.log(f, Date.now() - t0, "ms");
}
await browser.close({ silent: true });
