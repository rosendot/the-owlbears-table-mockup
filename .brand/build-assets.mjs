// Renders The Owlbear's Table brand assets from the cropped emblem.
// Run from the repo root. sharp isn't installed here — borrow the vault's:
//   NODE_PATH="…/atlas-studio-internal/node_modules" node .brand/build-assets.mjs
//
// Source: .brand/_emblem-crop.png — the top-left "emblem/badge" cell cropped out
// of the Gemini logo sheet. UNLIKE Ironwood's mark, this one is FULL-COLOUR (a
// lavender owlbear, indigo ring text, a purple d20) and already sits in the
// site palette — so we do NOT flatten it to one ink. We only key the pale
// lavender-white background out to transparency and keep the artwork as drawn.
//
// Background key: the bg is ~#f2f1fb, uniform. Alpha = how far each pixel is
// from that bg colour (far → opaque mark, near → transparent). This preserves
// every colour in the mark, unlike a luminance threshold which would eat the
// light lavender highlights.
import sharp from "sharp";

const SRC   = ".brand/_emblem-crop.png";
const BG     = { r: 242, g: 241, b: 251 };     // sampled background
const CREAM  = "#f5f3ff";                       // pale lavender-white (site --color-cream)
const DARK   = "#110e24";                        // near-black indigo (header/footer bg)
const INDIGO = "#4338ca";
const LAV    = "#a78bfa";

// Colour-distance alpha key: build a mask where distance-from-BG → alpha, then
// attach it to the original RGB so the mark keeps its own colours.
async function keyed(px) {
  const { data, info } = await sharp(SRC)
    .resize(px, px, { fit: "contain", background: CREAM })
    .ensureAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });

  const n = info.width * info.height;
  const rgb = Buffer.alloc(n * 3);
  const alpha = Buffer.alloc(n);
  const NEAR = 26;   // ≤ this distance from BG → fully transparent
  const FAR  = 60;   // ≥ this distance → fully opaque; between → ramp (soft edge)
  for (let i = 0; i < n; i++) {
    const s = i * info.channels;
    const r = data[s], g = data[s + 1], b = data[s + 2];
    rgb[i * 3] = r; rgb[i * 3 + 1] = g; rgb[i * 3 + 2] = b;
    const d = Math.sqrt((r - BG.r) ** 2 + (g - BG.g) ** 2 + (b - BG.b) ** 2);
    alpha[i] = d <= NEAR ? 0 : d >= FAR ? 255 : Math.round(((d - NEAR) / (FAR - NEAR)) * 255);
  }
  return sharp(rgb, { raw: { width: info.width, height: info.height, channels: 3 } })
    .joinChannel(alpha, { raw: { width: info.width, height: info.height, channels: 1 } })
    .png()
    .toBuffer();
}

// Emblem on an opaque tile (apple-touch + OG want no transparency). The mark is
// dark-lined, so a pale tile keeps it readable; DARK tile also works since the
// owlbear body is light — use the site cream so it matches the browser chrome.
async function tile(px, bg) {
  const inner = Math.round(px * 0.9);
  const pad = Math.round((px - inner) / 2);
  const em = await keyed(inner);
  return sharp({ create: { width: px, height: px, channels: 4, background: bg } })
    .composite([{ input: em, left: pad, top: pad }])
    .png()
    .toBuffer();
}

const out = [];

// ── Favicons / PWA / Apple touch ──────────────────────────────────────────
// Full-colour mark on transparency for the tab + PWA icons.
await sharp(await keyed(64)).resize(32, 32).webp({ quality: 92 }).toFile("public/favicon-32.webp"); out.push("favicon-32.webp");
await sharp(await keyed(192)).webp({ quality: 90 }).toFile("public/icon-192.webp"); out.push("icon-192.webp");
await sharp(await keyed(512)).webp({ quality: 90 }).toFile("public/icon-512.webp"); out.push("icon-512.webp");
await sharp(await keyed(512)).png().toFile("public/icon-512.png"); out.push("icon-512.png");
await sharp(await tile(180, CREAM)).png().toFile("public/apple-touch-icon.png"); out.push("apple-touch-icon.png");

// ── On-site mark ──────────────────────────────────────────────────────────
// Header + footer are BOTH --color-dark (#110e24). The owlbear body is light
// lavender and the ring text is indigo — the indigo ring can vanish on the dark
// bar. So the on-site mark sits on a subtle pale disc, keeping it legible on
// dark while preserving the artwork's own colours.
async function discMark(px) {
  const inner = Math.round(px * 0.92);
  const pad = Math.round((px - inner) / 2);
  const em = await keyed(inner);
  return sharp({ create: { width: px, height: px, channels: 4, background: CREAM } })
    .composite([{ input: em, left: pad, top: pad }])
    .png()
    .toBuffer();
}
await discMark(512).then((b) => sharp(b).png().toFile("public/emblem.png")); out.push("public/emblem.png");
await keyed(512).then((b) => sharp(b).png().toFile("public/emblem-transparent.png")); out.push("public/emblem-transparent.png");
await discMark(512).then((b) => sharp(b).png().toFile(".brand/emblem.png")); out.push(".brand/emblem.png");

// ── OG / social share card, 1200x630 ──────────────────────────────────────
const emblemForOg = await tile(240, CREAM);
const card = `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630">
  <rect width="1200" height="630" fill="${CREAM}"/>
  <text x="404" y="214" font-family="Georgia, 'Times New Roman', serif" font-size="66" font-weight="700" fill="${DARK}">The Owlbear's Table</text>
  <text x="408" y="258" font-family="Helvetica, Arial, sans-serif" font-size="22" font-weight="600" letter-spacing="5" fill="${INDIGO}">PROVIDENCE · RHODE ISLAND</text>
  <text x="100" y="430" font-family="Georgia, 'Times New Roman', serif" font-size="34" fill="${DARK}">A board game café, hobby shop, and bookable play space.</text>
  <rect x="100" y="500" width="1000" height="1.6" fill="${INDIGO}" opacity=".35"/>
  <text x="100" y="546" font-family="Helvetica, Arial, sans-serif" font-size="20" font-weight="600" letter-spacing="3.2" fill="${INDIGO}">GATHER · PLAY · STAY A WHILE</text>
  <text x="1100" y="546" text-anchor="end" font-family="Helvetica, Arial, sans-serif" font-size="20" font-weight="600" letter-spacing="3.2" fill="${LAV}">CONCEPT BUILD</text>
</svg>`;
const cardBuf = await sharp(Buffer.from(card), { density: 150 }).resize(1200, 630).png().toBuffer();
const ogComposed = await sharp(cardBuf).composite([{ input: emblemForOg, left: 100, top: 92 }]).toBuffer();
await sharp(ogComposed).png().toFile("public/og-image.png"); out.push("og-image.png");
await sharp(ogComposed).webp({ quality: 88 }).toFile("public/og-image.webp"); out.push("og-image.webp");

console.log("wrote:", out.join(", "));
