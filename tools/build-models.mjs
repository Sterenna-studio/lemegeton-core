// Prépare les modèles 3D publiés dans gallery/modeles/ (page sterenna.fr/lemegeton/modeles/).
//
// Les sources restent locales (02_SOURCES_3D, 05_EXPORTS, ignorées par Git) : ce script en
// tire des copies allégées pour le Web avec glTF-Transform (maillage simplifié, positions
// quantifiées, textures WebP 1024 px), sans compression qui demanderait un décodeur externe.
// Il copie aussi la visionneuse model-viewer (Apache-2.0) dans gallery/modeles/vendor/.
// Le maillage maître (sans UV ni texture) a la géométrie du modèle texturé : la page le montre
// en retirant les textures de texture.glb, au lieu d'un fichier de 15 Mo.
// Seuls les modèles de provenance connue sont publiés : ceux de 06_MODEL/ restent locaux
// (provenance et licence à confirmer, voir 06_MODEL/README.md).
//   node tools/build-models.mjs            (tous)
//   node tools/build-models.mjs texture    (un seul)
import { execFileSync } from "node:child_process";
import { copyFileSync, existsSync, mkdirSync, mkdtempSync, statSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = dirname(dirname(fileURLToPath(import.meta.url)));
const out = join(root, "gallery", "modeles");
const GLTF_TRANSFORM = "@gltf-transform/cli@4.5.1";
const MODEL_VIEWER = "@google/model-viewer@4.4.0";

export const MODELS = [
  { id: "texture", source: "02_SOURCES_3D/Rusty Retrobot.glb", ratio: 0.08 },
  { id: "generation-0410", source: "02_SOURCES_3D/sample_2026-10-04T011302.925.glb", ratio: 0.3 },
  { id: "salut-etude", source: "05_EXPORTS/ATELIER_V4/LEMEGETON_WAVE_ETUDE.glb", ratio: 0.08 },
];

const win = process.platform === "win32";
const npx = win ? "npx.cmd" : "npx";
// Sous Windows, npx passe par le shell : un chemin avec espace doit être entre guillemets.
const arg = (value) => (win && /\s/.test(value) ? `"${value}"` : value);
const wanted = process.argv.slice(2);
mkdirSync(out, { recursive: true });
for (const model of MODELS) {
  if (wanted.length && !wanted.includes(model.id)) continue;
  const source = join(root, model.source);
  if (!existsSync(source)) throw new Error(`source absente : ${model.source}`);
  const target = join(out, `${model.id}.glb`);
  execFileSync(npx, ["-y", GLTF_TRANSFORM, "optimize", arg(source), arg(target),
    "--compress", "quantize", "--simplify-ratio", String(model.ratio), "--simplify-error", String(model.error ?? 0.002),
    "--texture-compress", "webp", "--texture-size", "1024"], { stdio: ["ignore", "ignore", "inherit"], shell: win });
  console.log(`${model.id}.glb : ${(statSync(target).size / 1048576).toFixed(2)} Mo (depuis ${model.source})`);
}

if (!wanted.length || wanted.includes("vendor")) {
  const temp = mkdtempSync(join(tmpdir(), "model-viewer-"));
  execFileSync("npm", ["pack", MODEL_VIEWER, "--silent", "--pack-destination", arg(temp)], { stdio: "ignore", shell: win });
  execFileSync("tar", ["-xzf", "google-model-viewer-4.4.0.tgz"], { cwd: temp }); // GNU tar lit « C: » comme un hôte distant
  mkdirSync(join(out, "vendor"), { recursive: true });
  copyFileSync(join(temp, "package", "dist", "model-viewer.min.js"), join(out, "vendor", "model-viewer.min.js"));
  copyFileSync(join(temp, "package", "LICENSE"), join(out, "vendor", "LICENSE-model-viewer.txt"));
  writeFileSync(join(out, "vendor", "README.md"), `model-viewer ${MODEL_VIEWER.split("@").at(-1)} (Google, Apache-2.0), copié par tools/build-models.mjs depuis npm.\n`);
  console.log(`vendor/model-viewer.min.js : ${MODEL_VIEWER}`);
}
