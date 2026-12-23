// Page « Versions SVG » en galerie : une rangée de vignettes (une par version) et, en dessous,
// la version choisie en grand, vivante (robot.js). Le choix se garde dans l'adresse (#v1 à #v5).
// Sans JavaScript, les vignettes restent cachées et les cinq versions s'affichent en grille.
(() => {
  const nav = document.querySelector("[data-vignettes]");
  const grille = document.querySelector("[data-galerie]");
  if (!nav || !grille) return;
  const cartes = [...grille.querySelectorAll(".page-card[id]")];
  const boutons = [...nav.querySelectorAll("[data-cible]")];
  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
  function choisir(id, { defiler = false, garder = true } = {}) {
    const carte = cartes.find((item) => item.id === id) ?? cartes[cartes.length - 1];
    for (const item of cartes) {
      item.hidden = item !== carte;
      item.classList.toggle("is-choisi", item === carte);
    }
    for (const bouton of boutons) bouton.setAttribute("aria-pressed", String(bouton.dataset.cible === carte.id));
    // Sur téléphone, la rangée défile : y amener la vignette choisie (sans bouger la page).
    const actif = boutons.find((bouton) => bouton.dataset.cible === carte.id);
    if (actif && nav.scrollWidth > nav.clientWidth) {
      const ecart = actif.getBoundingClientRect().left - nav.getBoundingClientRect().left;
      nav.scrollLeft += ecart - (nav.clientWidth - actif.offsetWidth) / 2;
    }
    if (garder) history.replaceState(null, "", `#${carte.id}`);
    if (defiler) carte.scrollIntoView({ behavior: reduced.matches ? "auto" : "smooth", block: "start" });
  }
  nav.hidden = false;
  grille.classList.add("is-galerie");
  for (const bouton of boutons) bouton.addEventListener("click", () => choisir(bouton.dataset.cible, { defiler: true }));
  window.addEventListener("hashchange", () => choisir(location.hash.slice(1), { garder: false }));
  // Par défaut, la dernière version ; avec #v2, celle-là.
  choisir(location.hash.slice(1), { garder: false });
})();
