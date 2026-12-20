import { writeFile } from "node:fs/promises";
import { join } from "node:path";
import { pathToFileURL } from "node:url";

export function indexNowKeyFile(key: string) {
  if (!/^[a-zA-Z0-9-]{8,128}$/.test(key)) throw new Error("Invalid IndexNow key.");
  return `${key}.txt`;
}

export async function writeIndexNowKey(buildRoot: string, key: string) {
  await writeFile(join(buildRoot, indexNowKeyFile(key)), key);
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const key = process.env.INDEXNOW_KEY;
  if (key) await writeIndexNowKey("build/client", key);
}
