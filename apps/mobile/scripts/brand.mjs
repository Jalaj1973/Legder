import { Resvg } from "@resvg/resvg-js";
import { readFileSync, writeFileSync } from "node:fs";
const svg = readFileSync("assets/ledger.svg", "utf8");
for (const [name, width] of [
  ["icon", 1024],
  ["mark", 320],
  ["favicon", 64],
]) {
  const image = new Resvg(
    name === "icon" ? svg : svg.replace("<rect ", '<rect rx="16" '),
    { fitTo: { mode: "width", value: width } },
  );
  writeFileSync("assets/" + name + ".png", image.render().asPng());
}
