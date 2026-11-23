// Lobby branding and window title.
(() => {
  if (window.__aimBrandName) return;
  window.__aimBrandName = true;
  const NAME = "Vaim";

  function makeWordmark() {
    const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
    svg.setAttribute("class", "hall-brand-logo hall-brand-wordmark");
    svg.setAttribute("viewBox", "0 0 112 32");
    svg.setAttribute("role", "img");
    svg.setAttribute("aria-label", NAME);
    svg.innerHTML =
      '<polygon points="4,4 13,4 21,24 29,4 38,4 25,29 17,29" fill="#ff4655"/>' +
      '<text x="41" y="26" fill="#f4f5f7" font-family="\'Segoe UI\',Arial,sans-serif" font-weight="900" font-size="26" letter-spacing="2">AIM</text>';
    return svg;
  }

  function fix() {
    if (!document.title) {
      document.title = NAME;
    }
    const brand = document.querySelector(".hall-topnav .hall-brand");
    if (!brand || brand.dataset.vaimBrand === "1" || brand.querySelector(".hall-brand-logo")) return;
    brand.dataset.vaimBrand = "1";

    const logo = new Image();
    logo.className = "hall-brand-logo";
    logo.alt = NAME;
    logo.onload = () => {
      if (!brand.querySelector(".hall-brand-logo")) brand.append(logo);
    };
    logo.onerror = () => {
      if (!brand.querySelector(".hall-brand-logo")) brand.append(makeWordmark());
    };
    logo.src = "/local/vaim-logo.png"; // Drop a custom PNG here to replace the temporary VAIM SVG wordmark.
  }

  fix();
  const title = document.querySelector("head > title");
  if (title) new MutationObserver(fix).observe(title, { childList: true, characterData: true, subtree: true });
  setInterval(fix, 1000);
})();
