const fs = require("node:fs");
const path = require("node:path");
const zlib = require("node:zlib");

const root = __dirname;
const output = path.join(root, "public");
fs.rmSync(output, { recursive: true, force: true });
fs.mkdirSync(output, { recursive: true });

function crc32(buf) {
  let c = 0xffffffff;
  for (const byte of buf) {
    c ^= byte;
    for (let k = 0; k < 8; k++) c = (c >>> 1) ^ ((c & 1) ? 0xedb88320 : 0);
  }
  return (c ^ 0xffffffff) >>> 0;
}
function dosDateTime(d) {
  const year = Math.max(1980, d.getFullYear());
  return {
    date: ((year - 1980) << 9) | ((d.getMonth() + 1) << 5) | d.getDate(),
    time: (d.getHours() << 11) | (d.getMinutes() << 5) | Math.floor(d.getSeconds() / 2)
  };
}
function makeZip(entries) {
  const local = [], central = [];
  let offset = 0;
  const stamp = dosDateTime(new Date());
  for (const entry of entries) {
    const name = Buffer.from(entry.name.replace(/\\/g, "/"), "utf8");
    const plain = entry.data;
    const packed = zlib.deflateRawSync(plain, { level: 9 });
    const crc = crc32(plain);
    const lh = Buffer.alloc(30);
    lh.writeUInt32LE(0x04034b50, 0); lh.writeUInt16LE(20, 4);
    lh.writeUInt16LE(0x0800, 6); lh.writeUInt16LE(8, 8);
    lh.writeUInt16LE(stamp.time, 10); lh.writeUInt16LE(stamp.date, 12);
    lh.writeUInt32LE(crc, 14); lh.writeUInt32LE(packed.length, 18);
    lh.writeUInt32LE(plain.length, 22); lh.writeUInt16LE(name.length, 26);
    lh.writeUInt16LE(0, 28);
    local.push(lh, name, packed);

    const ch = Buffer.alloc(46);
    ch.writeUInt32LE(0x02014b50, 0); ch.writeUInt16LE(20, 4);
    ch.writeUInt16LE(20, 6); ch.writeUInt16LE(0x0800, 8);
    ch.writeUInt16LE(8, 10); ch.writeUInt16LE(stamp.time, 12);
    ch.writeUInt16LE(stamp.date, 14); ch.writeUInt32LE(crc, 16);
    ch.writeUInt32LE(packed.length, 20); ch.writeUInt32LE(plain.length, 24);
    ch.writeUInt16LE(name.length, 28); ch.writeUInt16LE(0, 30);
    ch.writeUInt16LE(0, 32); ch.writeUInt16LE(0, 34);
    ch.writeUInt16LE(0, 36); ch.writeUInt32LE(0, 38);
    ch.writeUInt32LE(offset, 42);
    central.push(ch, name);
    offset += lh.length + name.length + packed.length;
  }
  const centralData = Buffer.concat(central);
  const end = Buffer.alloc(22);
  end.writeUInt32LE(0x06054b50, 0); end.writeUInt16LE(0, 4);
  end.writeUInt16LE(0, 6); end.writeUInt16LE(entries.length, 8);
  end.writeUInt16LE(entries.length, 10); end.writeUInt32LE(centralData.length, 12);
  end.writeUInt32LE(offset, 16); end.writeUInt16LE(0, 20);
  return Buffer.concat([...local, centralData, end]);
}

const wheel = path.join(root, "kolo_losujace_discord.html");
const cardsDir = path.join(root, "kolo_karty");
if (!fs.existsSync(wheel) || !fs.existsSync(cardsDir)) {
  throw new Error("Missing wheel source or kolo_karty folder");
}
const menu = path.join(root, "menu_start.html");
const orgPage = path.join(root, "org_oski.html");
const rulesPage = path.join(root, "regulamin_crime.html");
if (!fs.existsSync(menu)) throw new Error("Missing launcher source: menu_start.html");
if (!fs.existsSync(orgPage)) throw new Error("Missing org page source: org_oski.html");
if (!fs.existsSync(rulesPage)) throw new Error("Missing crime rules source: regulamin_crime.html");
const version = JSON.parse(fs.readFileSync(path.join(root, "update-version.json"), "utf8"));
if (process.env.UPDATE_VERSION) version.version = process.env.UPDATE_VERSION;
const contentVersion = String(version.version);
const versionParts = contentVersion.split(".");
if (versionParts.length !== 3 || versionParts.some(part => !part || [...part].some(char => char < "0" || char > "9"))) {
  throw new Error("Invalid update version");
}
let menuSource = fs.readFileSync(menu, "utf8");
const installedVersionPattern = /const installedVersion='[^']*';/;
if (!installedVersionPattern.test(menuSource)) throw new Error("Missing installed version marker in menu_start.html");
menuSource = menuSource.replace(installedVersionPattern, "const installedVersion='" + contentVersion + "';");
const appVersionLabel = '<b id="launcherVersion">';
const appVersionStart = menuSource.indexOf(appVersionLabel);
if (appVersionStart < 0) throw new Error("Missing app version label in menu_start.html");
const appVersionEnd = menuSource.indexOf("</b>", appVersionStart);
if (appVersionEnd < 0) throw new Error("Invalid app version label in menu_start.html");
menuSource = menuSource.slice(0, appVersionStart) + appVersionLabel + contentVersion + menuSource.slice(appVersionEnd);

const contentVersionLabel = '<b id="contentVersion">';
const contentVersionStart = menuSource.indexOf(contentVersionLabel);
if (contentVersionStart < 0) throw new Error("Missing content version label in menu_start.html");
const contentVersionEnd = menuSource.indexOf("</b>", contentVersionStart);
if (contentVersionEnd < 0) throw new Error("Invalid content version label in menu_start.html");
menuSource = menuSource.slice(0, contentVersionStart) + contentVersionLabel + contentVersion + menuSource.slice(contentVersionEnd);

const entries = [
  { name: "menu_start.html", data: Buffer.from(menuSource, "utf8") },
  { name: "kolo_losujace_discord.html", data: fs.readFileSync(wheel) },
  { name: "org_oski.html", data: fs.readFileSync(orgPage) },
  { name: "regulamin_crime.html", data: fs.readFileSync(rulesPage) }
];
for (const name of fs.readdirSync(cardsDir).sort()) {
  const file = path.join(cardsDir, name);
  if (fs.statSync(file).isFile()) entries.push({ name: "kolo_karty/" + name, data: fs.readFileSync(file) });
}

fs.writeFileSync(path.join(output, "content.zip"), makeZip(entries));
fs.writeFileSync(path.join(output, "version.json"), JSON.stringify({
  version: version.version,
  package: "content.zip"
}, null, 2) + "\n");
console.log("Prepared update feed " + version.version);
