// Construit gallery/truescreen.js : le visage de Lemegeton de minitel-musee pour le mode
// « true screen » des SVG (voir tools/truescreen/main.js). Comme tools/build-eyes.mjs, le
// moteur n'est pas recopié : il est assemblé depuis le dépôt minitel-musee voisin.
//   node tools/build-truescreen.mjs
//   MINITEL_MUSEE=../ailleurs/minitel-musee node tools/build-truescreen.mjs
import { execFileSync } from "node:child_process";
import { createRequire } from "node:module";
import { join, resolve } from "node:path";
import { root, versionPages } from "./lemegeton/common.mjs";

const musee = resolve(process.env.MINITEL_MUSEE ?? join(root, "..", "minitel-musee"));
const revision = execFileSync("git", ["-C", musee, "rev-parse", "--short", "HEAD"], { encoding: "utf8" }).trim();
const esbuild = createRequire(join(musee, "package.json"))("esbuild");
await esbuild.build({
  entryPoints: [join(root, "tools", "truescreen", "main.js")],
  outfile: join(root, "gallery", "truescreen.js"),
  bundle: true,
  minify: true,
  format: "iife",
  target: "es2020",
  platform: "browser",
  alias: { "@musee": join(musee, "src") },
  banner: { js: `/* True screen de Lemegeton : généré par tools/build-truescreen.mjs depuis minitel-musee ${revision}. Ne pas modifier à la main. */` },
  logLevel: "info",
});
versionPages();
