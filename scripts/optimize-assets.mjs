import { mkdir } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import sharp from "sharp";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const sourceLogo = path.join(root, "refs", "okami-solitaire_logo.png");
const sourceWolf = path.join(root, "refs", "okami-solitaire_lobo.png");
const assetDirectory = path.join(root, "src", "assets");
const iconDirectory = path.join(root, "public", "icons");

await Promise.all([
  mkdir(assetDirectory, { recursive: true }),
  mkdir(iconDirectory, { recursive: true })
]);

await Promise.all([
  sharp(sourceLogo)
    .resize({ width: 900, withoutEnlargement: true })
    .webp({ quality: 82, alphaQuality: 90, effort: 6 })
    .toFile(path.join(assetDirectory, "okami-logo.webp")),
  sharp(sourceWolf)
    .resize({ width: 720, withoutEnlargement: true })
    .webp({ quality: 80, alphaQuality: 88, effort: 6 })
    .toFile(path.join(assetDirectory, "okami-wolf.webp"))
]);

async function wolfIcon(size, safeArea = false) {
  const artSize = Math.round(size * (safeArea ? 0.68 : 0.86));
  const art = await sharp(sourceWolf)
    .extract({ left: 150, top: 0, width: 690, height: 690 })
    .resize(artSize, artSize, { fit: "cover", position: "north" })
    .png()
    .toBuffer();
  const inset = Math.round((size - artSize) / 2);

  return sharp({
    create: {
      width: size,
      height: size,
      channels: 4,
      background: "#130f11"
    }
  })
    .composite([{ input: art, left: inset, top: inset }])
    .png({ compressionLevel: 9 });
}

await Promise.all([
  (await wolfIcon(192)).toFile(path.join(iconDirectory, "icon-192.png")),
  (await wolfIcon(512)).toFile(path.join(iconDirectory, "icon-512.png")),
  (await wolfIcon(512, true)).toFile(
    path.join(iconDirectory, "icon-maskable-512.png")
  ),
  (await wolfIcon(180)).toFile(
    path.join(iconDirectory, "apple-touch-icon.png")
  )
]);

console.log("Optimized Okami artwork and PWA icons.");
