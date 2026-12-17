// Run with node bundle.js to rebuild the offline demo after editing the source.
const fs = require("node:fs");
const path = require("node:path");
const read = name => fs.readFileSync(path.join(__dirname,name),"utf8").trim();
const fonts = ["Jersey10", "VT323"];
let css = read("workshop.css");
for (const name of fonts) {
  const data = fs.readFileSync(path.join(__dirname,name+".ttf")).toString("base64");
  css = css.replace(name+".ttf","data:font/ttf;base64,"+data);
  css += "\n/* "+name+"\n"+read(name+"-OFL.txt")+"\n*/";
}
let html = read("index.html").replace('<link rel="stylesheet" href="workshop.css">', () => "<style>\n"+css+"\n</style>");
const scripts = [];
html = html.replace(/^\s*<script src="([\w.-]+)" defer><\/script>/gm, (_,name) => {
  scripts.push("<script>\n"+read(name)+"\n</script>");
  return "";
});
html = html.replace("</body>", () => scripts.join("\n")+"\n</body>");
fs.writeFileSync(path.join(__dirname,"rover-run.html"),html+"\n");
