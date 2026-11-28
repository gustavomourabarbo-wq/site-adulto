import { NextRequest, NextResponse } from "next/server";

const PALETTES: Record<string, { c1: string; c2: string; label: string }> = {
  "velvet-midnight": { c1: "#9f1239", c2: "#3b0764", label: "VELVET MIDNIGHT" },
  "crimson-suite": { c1: "#be123c", c2: "#1e1b4b", label: "SUÍTE CARMESIM" },
  "obsidian-penthouse": { c1: "#6d28d9", c2: "#881337", label: "OBSIDIAN PENTHOUSE" },
  "duet-violet": { c1: "#7e22ce", c2: "#4c0519", label: "DUETO EM VIOLETA" },
  "nocturne-vip": { c1: "#e11d48", c2: "#581c87", label: "NOCTURNE VIP" },
  "silk-shadow": { c1: "#881337", c2: "#18181b", label: "SEDA & SOMBRA" },
};

export async function GET(
  _req: NextRequest,
  context: { params: Promise<{ slug: string }> }
) {
  const { slug } = await context.params;
  const p = PALETTES[slug] || { c1: "#9f1239", c2: "#4c1d95", label: slug.toUpperCase() };

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1280 720">
  <defs>
    <linearGradient id="g" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="#070709"/>
      <stop offset="48%" stop-color="${p.c2}"/>
      <stop offset="100%" stop-color="${p.c1}"/>
    </linearGradient>
    <radialGradient id="r" cx="72%" cy="32%" r="55%">
      <stop offset="0%" stop-color="rgba(255,255,255,0.16)"/>
      <stop offset="100%" stop-color="rgba(0,0,0,0)"/>
    </radialGradient>
  </defs>
  <rect width="1280" height="720" fill="url(#g)"/>
  <rect width="1280" height="720" fill="url(#r)"/>
  <circle cx="960" cy="240" r="190" fill="none" stroke="rgba(255,255,255,0.09)" stroke-width="1.5"/>
  <circle cx="960" cy="240" r="110" fill="none" stroke="rgba(255,255,255,0.14)" stroke-width="1"/>
  <text x="72" y="590" fill="rgba(255,255,255,0.55)" font-family="system-ui,sans-serif" font-size="18" letter-spacing="6">NOIRVÉ ORIGINAL CINEMA • 18+</text>
  <text x="72" y="646" fill="#ffffff" font-family="Georgia,serif" font-size="44" font-weight="600" letter-spacing="2">${p.label}</text>
</svg>`;

  return new NextResponse(svg, {
    headers: {
      "Content-Type": "image/svg+xml",
      "Cache-Control": "public, max-age=86400",
    },
  });
}
