// Page des modèles 3D : chargement à la demande (les .glb font 3 à 4 Mo) et bouton
// « Sans texture » qui montre le maillage maître (même géométrie que le modèle texturé).
for (const button of document.querySelectorAll("[data-load]")) {
  button.addEventListener("click", () => document.getElementById(button.dataset.load)?.dismissPoster());
}

const whenLoaded = (viewer) => (viewer.loaded ? Promise.resolve() : new Promise((resolve) => {
  viewer.addEventListener("load", resolve, { once: true });
  viewer.dismissPoster();
}));

for (const button of document.querySelectorAll("[data-untexture]")) {
  const viewer = document.getElementById(button.dataset.untexture);
  let saved = null;
  button.addEventListener("click", async () => {
    await whenLoaded(viewer);
    const materials = viewer.model?.materials ?? [];
    const pbr = (material) => material.pbrMetallicRoughness;
    if (!saved) {
      saved = materials.map((material) => ({
        color: pbr(material).baseColorTexture.texture,
        roughness: pbr(material).metallicRoughnessTexture.texture,
        normal: material.normalTexture.texture,
        factor: pbr(material).baseColorFactor,
      }));
      for (const material of materials) {
        pbr(material).baseColorTexture.setTexture(null);
        pbr(material).metallicRoughnessTexture.setTexture(null);
        material.normalTexture.setTexture(null);
        pbr(material).setBaseColorFactor([0.78, 0.76, 0.72, 1]);
      }
      button.setAttribute("aria-pressed", "true");
    } else {
      materials.forEach((material, index) => {
        const item = saved[index];
        pbr(material).baseColorTexture.setTexture(item.color);
        pbr(material).metallicRoughnessTexture.setTexture(item.roughness);
        material.normalTexture.setTexture(item.normal);
        pbr(material).setBaseColorFactor(item.factor);
      });
      saved = null;
      button.setAttribute("aria-pressed", "false");
    }
  });
}

// Modèles articulés : leurs animations d'exemple, chacun dans sa fiche.
const animes = [...document.querySelectorAll("[data-anime]")];
for (const button of animes) {
  button.addEventListener("click", () => {
    const fiche = button.closest("figure"), viewer = fiche.querySelector("model-viewer");
    viewer.animationName = button.dataset.anime;
    viewer.play();
    for (const b of fiche.querySelectorAll("[data-anime]")) b.setAttribute("aria-pressed", String(b === button));
  });
}
if (matchMedia("(prefers-reduced-motion: reduce)").matches) document.querySelectorAll("#mv-a02, #mv-rig").forEach((v) => v.removeAttribute("autoplay"));
