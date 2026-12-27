const fs = require("node:fs");
const path = require("node:path");

const desktopDir = __dirname;
const source = path.resolve(desktopDir, "../app/assets/www");
const destination = path.join(desktopDir, "web");

if (!fs.existsSync(path.join(source, "index.html"))) {
  throw new Error(`Web app not found: ${source}`);
}
fs.rmSync(destination, { recursive: true, force: true });
fs.cpSync(source, destination, { recursive: true });
console.log(`Prepared ${fs.readdirSync(destination).length} web files in ${destination}`);
