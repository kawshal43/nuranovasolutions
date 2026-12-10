import fs from "node:fs/promises";
import path from "node:path";
import { createHash } from "node:crypto";
import sharp from "sharp";

// Originals stay intact. Content hashes make long-lived browser caching safe.
const root = path.resolve(import.meta.dirname, "..");
const output = path.join(root, "public/media");
const manifest = {};
let sourceBytes = 0, outputBytes = 0, generated = 0;
await fs.mkdir(output, { recursive: true });

async function visit(directory, prefix) {
  for (const item of await fs.readdir(directory, { withFileTypes: true })) {
    if (item.name.startsWith(".") || item.name === "media" || item.name === "photograogy" || item.name === "favicon.png") continue;
    const filename = path.join(directory, item.name);
    if (item.isDirectory()) {
      await visit(filename, prefix + item.name + "/");
      continue;
    }
    if (!/\.(png|jpe?g|webp)$/i.test(item.name)) continue;
    const key = prefix + item.name;
    const bytes = await fs.readFile(filename);
    const metadata = await sharp(bytes).metadata();
    const isLarge = /-large\.webp$/.test(key);
    const isGallery = key.includes("/gallery/");
    const isVideoPoster = key.startsWith("/src-assets/video-posters/");
    const targets = isVideoPoster ? [320, 480, 720, 960]
      : isLarge ? [960, 1600, 2000] : isGallery ? [360, 720, 1100] : [160, 480, 960];
    const quality = isLarge ? 80 : 76;
    const hash = createHash("sha256").update(bytes).update(JSON.stringify({ targets, quality, version: 1 })).digest("hex").slice(0, 16);
    const stem = path.parse(item.name).name.replace(/[^a-z0-9-]/gi, "-");
    const sourceWidth = metadata.autoOrient?.width ?? metadata.width;
    const sourceHeight = metadata.autoOrient?.height ?? metadata.height;
    const widths = [...new Set(targets.map((width) => Math.min(width, sourceWidth)))];
    const variants = [];
    for (const width of widths) {
      const name = `${stem}-${hash}-${width}.webp`;
      const destination = path.join(output, name);
      try {
        await fs.access(destination);
      } catch {
        await sharp(bytes).rotate().resize({ width, withoutEnlargement: true }).webp({ quality, effort: 4 }).toFile(destination);
        generated++;
      }
      outputBytes += (await fs.stat(destination)).size;
      variants.push({ src: "/media/" + name, width });
    }
    sourceBytes += bytes.length;
    manifest[key] = { width: sourceWidth, height: sourceHeight, variants };
    if (Object.keys(manifest).length % 50 === 0) console.log(`Prepared ${Object.keys(manifest).length} images…`);
  }
}

await visit(path.join(root, "src/assets"), "/src-assets/");
await visit(path.join(root, "public"), "/");
await sharp(path.join(root, "public/Logo.PNG")).resize({ width: 48, height: 48, fit: "contain", background: "#00000000" }).png().toFile(path.join(root, "public/favicon.png"));
const json = JSON.stringify(manifest);
await fs.writeFile(path.join(root, "src/data/imageManifest.json"), json + "\n");
console.log(`Images: ${Object.keys(manifest).length} sources, ${generated} variants generated; ${(sourceBytes / 1e6).toFixed(1)} MB originals → ${(outputBytes / 1e6).toFixed(1)} MB across all responsive sizes.`);
