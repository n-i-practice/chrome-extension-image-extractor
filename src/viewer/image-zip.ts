import { downloadZip } from "client-zip";

// Chrome のホスト権限はポートを区別しない。data: と blob: は権限要求の対象外。
export function imageHostPatterns(urls: string[]): string[] {
  const patterns = new Set<string>();
  for (const url of urls) {
    const { protocol, hostname } = new URL(url);
    if (protocol === "http:" || protocol === "https:") {
      if (hostname.includes("*")) throw new Error("Invalid image host");
      patterns.add(`${protocol}//${hostname}/*`);
    }
  }
  return [...patterns];
}

const imageExtensions = new Map([
  ["image/jpeg", "jpg"], ["image/jpg", "jpg"], ["image/png", "png"],
  ["image/webp", "webp"], ["image/avif", "avif"], ["image/gif", "gif"],
  ["image/svg+xml", "svg"], ["image/bmp", "bmp"], ["image/apng", "apng"],
  ["image/x-icon", "ico"], ["image/vnd.microsoft.icon", "ico"],
  ["image/tiff", "tif"], ["image/jxl", "jxl"], ["image/heic", "heic"],
]);

function imageFilename(url: string, type: string): string {
  const source = new URL(url);
  let filename = "";
  if (source.protocol === "http:" || source.protocol === "https:") {
    filename = source.pathname.split("/").pop() ?? "";
    try {
      filename = decodeURIComponent(filename);
    } catch {
      // 不正なパーセント表記はそのままファイル名として扱う。
    }
  }
  // パス区切りや制御文字を除き、ZIP直下に格納する。
  const base = filename.replace(/\.[a-z0-9]+$/i, "")
    .replace(/[\\/:*?"<>|\x00-\x1f\u202a-\u202e\u2066-\u2069]/g, "_")
    .replace(/^[. ]+|[. ]+$/g, "");
  const stem = Array.from(base).slice(0, 60).join("") || "image";
  const suffix = filename.match(/\.(jpe?g|png|webp|avif|gif|svg|bmp|apng|ico|tiff?|jxl|heic)$/i);
  const extension = imageExtensions.get(type) ?? suffix?.[1].toLowerCase() ?? "image";
  return `${stem}.${extension}`;
}

function filenameKey(filename: string): string {
  // 小文字だけでは語末の ς と σ が分かれる。比較用のキーだけを大文字に揃える。
  return filename.normalize().toLowerCase().toUpperCase().normalize();
}

function uniqueFilename(filename: string, used: Set<string>): string {
  // 連番を外した場合も Windows で展開できるよう、予約名と大文字小文字の衝突を避ける。
  if (/^(con|prn|aux|nul|com[1-9¹²³]|lpt[1-9¹²³]) *\./i.test(filename)) {
    filename = "_" + filename;
  }
  const dot = filename.lastIndexOf(".");
  let candidate = filename;
  let key = filenameKey(candidate);
  let suffix = 1;
  while (used.has(key)) {
    candidate = `${filename.slice(0, dot)} (${suffix++})${filename.slice(dot)}`;
    key = filenameKey(candidate);
  }
  used.add(key);
  return candidate;
}

export async function createImageZip(
  urls: string[],
  numberFiles: boolean,
  onProgress: (current: number) => void,
) {
  const usedNames = new Set<string>();
  let count = 0;
  async function* entries() {
    for (const [index, url] of urls.entries()) {
      onProgress(index + 1);
      let image: Blob;
      try {
        const response = await fetch(url, {
          credentials: "include",
          referrerPolicy: "no-referrer",
          signal: AbortSignal.timeout(30000),
        });
        if (!response.ok) continue;
        // 1枚分の受信が完了してからZIPへ渡し、途中で切れた画像は除外する。
        image = await response.blob();
      } catch {
        continue;
      }
      const type = image.type.split(";")[0].trim().toLowerCase();
      if (!image.size || (type && !type.startsWith("image/") && type !== "application/octet-stream")) {
        continue;
      }
      const filename = imageFilename(url, type);
      const name = numberFiles
        ? `${String(index + 1).padStart(4, "0")}_${filename}`
        : uniqueFilename(filename, usedNames);
      yield { name, input: image };
      count++;
    }
  }

  const blob = await downloadZip(entries()).blob();
  return { blob, count };
}
