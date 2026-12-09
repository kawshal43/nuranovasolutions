import fs from "node:fs";
import path from "node:path";
import os from "node:os";
import { createRequire } from "node:module";

const require = createRequire(path.join(os.tmpdir(), "nuranova-ux-audit-tools", "package.json"));
const sharp = require("sharp");
const output = "public/services/bloom-capture";
fs.mkdirSync(path.join(output, "gallery"), { recursive: true });
for (const [source, name] of [
  ["bloom capture logo.png", "logo-dark.png"],
  ["bloom capture logoWhite.png", "logo-light.png"],
  ["bloom capture logo withslogan.png", "logo-with-slogan.png"],
]) fs.copyFileSync(path.join("D:/BloomCapture", source), path.join(output, name));

const categories = [];
let originalBytes = 0, previewBytes = 0;
for (const [folder, id, label, kicker, description] of [
  ["SHOOTS", "shoots", "Portrait Shoots", "Portraits with mood and movement", "Portrait sessions by Bloom Capture, from natural outdoor light to carefully composed candlelit stories."],
  ["GRADUATION", "graduation", "Graduation", "A milestone, beautifully remembered", "Graduation portraits and celebrations photographed by Bloom Capture."],
]) {
  const root = path.join("public/services/photograogy", folder);
  if (!fs.existsSync(root)) continue;
  const albums = [];
  const visit = async (directory) => {
    const entries = fs.readdirSync(directory, { withFileTypes: true });
    const files = entries.filter(e => e.isFile() && /\.(webp|jpe?g|png)$/i.test(e.name)).sort((a,b) => a.name.localeCompare(b.name, undefined, { numeric:true }));
    if (files.length) {
      const albumId = path.relative(root, directory).replaceAll("\\", "-") || "selected";
      const images = [];
      for (const file of files) {
        const source = path.join(directory, file.name);
        const stem = `${id}-${albumId}-${path.parse(file.name).name}`.replace(/[^a-z0-9-]/gi,"-");
        const preview = path.join(output, "gallery", stem + ".webp");
        const full = path.join(output, "gallery", stem + "-large.webp");
        const sourceTime = fs.statSync(source).mtimeMs;
        if (!fs.existsSync(preview) || fs.statSync(preview).mtimeMs < sourceTime) await sharp(source).rotate().resize({width:1100,withoutEnlargement:true}).webp({quality:85}).toFile(preview);
        if (!fs.existsSync(full) || fs.statSync(full).mtimeMs < sourceTime) await sharp(source).rotate().resize({width:2400,withoutEnlargement:true}).webp({quality:90}).toFile(full);
        const metadata = await sharp(preview).metadata();
        const prefix = "/services/bloom-capture/gallery/" + stem;
        images.push({src:prefix+".webp",fullSrc:prefix+"-large.webp",alt:`Bloom Capture ${id === "graduation" ? "graduation" : "portrait"} session ${albumId}, photograph ${images.length+1}`,width:metadata.width,height:metadata.height,shape:metadata.width>metadata.height?"wide":"portrait",albumId});
        originalBytes += fs.statSync(source).size;
        previewBytes += fs.statSync(preview).size;
      }
      albums.push({id:albumId,label:`Session ${albumId}`,images});
    }
    for (const entry of entries.filter(e => e.isDirectory())) await visit(path.join(directory,entry.name));
  };
  await visit(root);
  if (albums.length) categories.push({id,label,kicker,description,albums,images:albums.flatMap(a=>a.images)});
}
if (!categories.length) throw new Error("No photography found in the supplied folders.");
const reel = categories.flatMap(category => category.albums.flatMap(album => album.images.slice(0,2))).slice(0,10);
fs.writeFileSync("src/data/bloomPhotography.js", "// Bloom Capture photographs from the supplied SHOOTS and GRADUATION folders.\nexport const bloomPhotoCategories = "+JSON.stringify(categories,null,2)+";\nexport const bloomHeroPhotos = "+JSON.stringify(reel,null,2)+";\n");
console.log(JSON.stringify({categories:categories.map(c=>({name:c.label,albums:c.albums.length,photos:c.images.length})),originalMB:+(originalBytes/1e6).toFixed(1),previewMB:+(previewBytes/1e6).toFixed(1),logos:"Copied all three supplied originals without changes"}));
