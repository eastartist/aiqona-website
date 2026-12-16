// Saves the current Pizza Knight key art and screenshots from the Steam store
// into public/assets/steam.json. Runs every day on GitHub (see .github/workflows/publish.yml).
import { writeFile } from "node:fs/promises";

const APP_ID = "4122640";
const res = await fetch(`https://store.steampowered.com/api/appdetails?appids=${APP_ID}&l=english&filters=basic,screenshots`);
if (!res.ok) throw new Error(`Steam answered ${res.status}`);
const data = (await res.json())?.[APP_ID]?.data;
if (!data?.header_image) throw new Error("No data from Steam");

const out = {
  updated: new Date().toISOString(),
  header: data.header_image,
  screenshots: (data.screenshots || []).map((s) => ({ thumb: s.path_thumbnail, full: s.path_full })),
};
await writeFile(new URL("../public/assets/steam.json", import.meta.url), JSON.stringify(out, null, 2) + "\n");
console.log(`Saved key art and ${out.screenshots.length} screenshots`);
