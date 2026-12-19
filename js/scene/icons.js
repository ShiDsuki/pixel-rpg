/* pixel icons: rasterise every vector symbol once onto a small grid (hard threshold on alpha x luminance) and rebuild it from crisp cells */
(function pixelIcons(){
  const cv = document.createElement("canvas"), x = cv.getContext("2d", {willReadFrequently:true});
  document.querySelectorAll("svg defs symbol").forEach(sym => {
    if (sym.id === "i-corner") return;
    const vb = sym.getAttribute("viewBox").trim().split(/[\s,]+/).map(Number), G = vb[2] > 30 ? 24 : 16;
    const src = `<svg xmlns="http://www.w3.org/2000/svg" width="${G}" height="${G}" viewBox="${vb.join(" ")}" color="#fff" fill="none" stroke="#fff" stroke-width="${vb[2] / G * 1.1}" stroke-linecap="round" stroke-linejoin="round">${sym.innerHTML}</svg>`;
    const img = new Image();
    img.onload = () => {
      cv.width = cv.height = G; x.clearRect(0, 0, G, G); x.drawImage(img, 0, 0, G, G);
      const d = x.getImageData(0, 0, G, G).data; let solid = "", dim = "";
      for (let y = 0; y < G; y++) for (let X = 0, run = null; X <= G; X++) {
        const i = (y * G + X) * 4, v = X < G ? d[i + 3] / 255 * (d[i] + d[i + 1] + d[i + 2]) / 765 : 0, lv = v > .42 ? 2 : v > .16 ? 1 : 0;
        if (run && run[0] !== lv) { const p = `M${run[1]} ${y}h${X - run[1]}v1h-${X - run[1]}z`; if (run[0] === 2) solid += p; else dim += p; run = null; }
        if (lv && !run) run = [lv, X];
      }
      sym.setAttribute("viewBox", `0 0 ${G} ${G}`);
      sym.innerHTML = `<path d="${solid}" fill="currentColor" stroke="none"/>` + (dim ? `<path d="${dim}" fill="currentColor" stroke="none" opacity=".4"/>` : "");
    };
    img.src = "data:image/svg+xml;charset=utf-8," + encodeURIComponent(src);
  });
})();
