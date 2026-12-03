// GitHub Pages: unknown paths (e.g. /briefs/12) serve 404.html, so make it the app too.
import { copyFileSync } from "node:fs";
copyFileSync("dist/index.html", "dist/404.html");
console.log("dist/404.html written");
