import { env } from "./load-env.mjs";
import { build } from "esbuild";
import { mkdir, writeFile } from "node:fs/promises";
const result = await build({
  entryPoints: ["preview/index.jsx"],
  bundle: true,
  loader: { ".png": "dataurl" },
  write: false,
  minify: true,
  jsx: "automatic",
  alias: {
    "react-native": "react-native-web",
  },
  resolveExtensions: [
    ".web.tsx",
    ".web.ts",
    ".web.js",
    ".tsx",
    ".ts",
    ".js",
    ".jsx",
  ],
  define: {
    ...env,
    global: "globalThis",
    __DEV__: "false",
    "process.env.NODE_ENV": '"production"',
  },
});
await mkdir("dist", { recursive: true });
import { readFileSync } from "node:fs";
await mkdir("dist/fonts", { recursive: true });
await copyFile("assets/favicon.png", "dist/favicon.png");
const fontCSS = [];
for (const [, name, file] of readFileSync(
  "src/design/fonts.ts",
  "utf8",
).matchAll(/(\w+):\s*require\(\s*['"]@expo-google-fonts\/([^'"]+\.ttf)['"]/g)) {
  await copyFile(
    "../../node_modules/@expo-google-fonts/" + file,
    "dist/fonts/" + name + ".ttf",
  );
  fontCSS.push(
    `@font-face{font-family:${name};src:url('fonts/${name}.ttf') format('truetype');font-display:swap}`,
  );
}
if (fontCSS.length !== 6) throw Error("Missing preview font");
for (const family of ["dm-sans", "mukta", "fraunces"])
  await copyFile(
    "assets/" + family + "-license.txt",
    "dist/fonts/" + family + "-license.txt",
  );
await writeFile(
  "dist/preview.html",
  `<!doctype html><meta charset=utf-8><meta name=viewport content="width=device-width,initial-scale=1"><title>Ledger · Laptop preview</title>
<link rel="icon" href="favicon.png"><style>${fontCSS.join("")}body{margin:0;background:radial-gradient(ellipse at top,#f7fafa,#bdcfcb);display:grid;justify-items:center;align-content:center;height:100dvh;font:14px LedgerBody,system-ui;color:#485573}#root{display:flex;flex-direction:column;width:min(100vw,416px);height:min(848px,calc(100dvh - 64px));border-radius:32px;overflow:hidden;box-shadow:0 24px 64px #233b8326,0 0 0 1px #ffffff}footer a{color:inherit;text-decoration:none}footer a:hover{text-decoration:underline}footer{padding-top:16px}@media(max-width:480px){#root{border-radius:0;height:calc(100dvh - 40px)}footer{padding-top:8px}}nav{position:fixed;left:max(24px,calc(50vw - 504px));top:32px;bottom:32px;width:208px;overflow:auto;scrollbar-width:thin;padding:0 8px;color:#203238}nav strong,nav small{display:block}nav strong:before{content:"";display:inline-block;background:url(favicon.png) center/cover;width:32px;height:32px;border-radius:9px;vertical-align:middle;margin-right:8px}nav strong{font-family:LedgerDisplay;font-weight:400;font-size:28px;letter-spacing:-1px}nav small{color:#5c706a;font-size:14px;margin-top:8px}nav h2{font-size:11px;letter-spacing:1.5px;color:#365f61;margin:24px 0 8px;text-transform:uppercase}nav button,footer select{font:inherit;color:#203238;background:none;border:0;padding:8px;cursor:pointer;border-radius:16px}nav button{width:100%;display:block;text-align:left}nav button:hover,nav button:focus-visible{background:#fff;color:#365f61}footer select{background:#fff;font-weight:600;margin-right:16px;color:#365f61}.tour footer{padding-top:8px}.tour #root{height:min(848px,calc(100dvh - 80px))}@media(max-width:960px){nav{display:none}}@media(max-width:480px){.tour #root{height:calc(100dvh - 56px)}}@media(min-width:961px){footer select{display:none}}</style>
<div id="root"></div><footer><a href="preview.html">My Ledger</a> · <a href="preview.html?demo">Try sample data</a></footer>
<script>${result.outputFiles[0].text.replaceAll("</script", "<\\/script")}</script>`,
);
import { copyFile } from "node:fs/promises";
await mkdir("dist/ocr", { recursive: true });
for (const path of [
  "tesseract.js/dist/worker.min.js",
  "tesseract.js-core/tesseract-core-lstm.wasm.js",
  "@tesseract.js-data/eng/4.0.0_best_int/eng.traineddata.gz",
]) {
  await copyFile(
    "../../node_modules/" + path,
    "dist/ocr/" + path.split("/").at(-1),
  );
}
