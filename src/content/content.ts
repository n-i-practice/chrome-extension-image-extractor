import { extractBackgroundImages } from "./extractors/background-image";
import { getLargestFromSrcset } from "./extractors/srcset";
import { normalizeImageUrl } from "../shared/normalize-url";

// Chrome API の型を使うために @types/chrome が必要
// npm install --save-dev @types/chrome

function collectImages(): string[] {
  // 抽出した画像 URL の一覧（background に送る）
  const srcList: string[] = [];
  // 正規化後の URL を記録し、重複追加を防ぐ
  const seen = new Set<string>();

  // URL を正規化し、空・無効・既追加ならスキップする
  const addUrl = (url: string | null | undefined): void => {
    const normalized = normalizeImageUrl(url, location.href);
    if (!normalized || seen.has(normalized)) {
      return;
    }
    seen.add(normalized);
    srcList.push(normalized);
  };

  // ページ内のすべての <img> 要素を取得
  const imgs: HTMLImageElement[] = Array.from(document.querySelectorAll("img"));

  imgs.forEach((img) => {
    const srcset: string | null = img.getAttribute("srcset");
    let bestSrc: string | null = null;

    if (srcset) {
      bestSrc = getLargestFromSrcset(srcset);
    }

    if (bestSrc) {
      addUrl(bestSrc);
    } else if (img.currentSrc) {
      addUrl(img.currentSrc);
    } else if (img.src) {
      addUrl(img.src);
    }
  });

  // CSS background-image（要素 / ::before / ::after）
  for (const url of extractBackgroundImages()) {
    addUrl(url);
  }

  return srcList;
}

function extractImages(): void {
  void chrome.runtime.sendMessage({ type: "image-urls", payload: collectImages() });
}

// One observer per source document. Tokens invalidate queued deliveries after OFF/restart.
let collection: { id: string; token: string; seen: Set<string> } | null = null;
let observer: MutationObserver | null = null;
let scanTimer: number | undefined;
let pulseTimer: number | undefined;
function stopCollection(): void {
  collection = null;
  observer?.disconnect(); observer = null;
  window.clearTimeout(scanTimer); scanTimer = undefined;
  window.clearTimeout(pulseTimer); pulseTimer = undefined;
  document.removeEventListener("load", scheduleScan, true);
}
function scheduleScan(): void {
  if (!collection || scanTimer !== undefined) return;
  scanTimer = window.setTimeout(() => { scanTimer = undefined; void scan(); }, 300);
}
async function scan(): Promise<void> {
  const current = collection;
  if (!current) return;
  const additions = collectImages().filter(url => !current.seen.has(url)).slice(0, 1500);
  try {
    const response = await chrome.runtime.sendMessage({type: "collection-batch", sessionId: current.id,
      token: current.token, payload: additions});
    if (collection !== current) return;
    if (!response?.enabled) { stopCollection(); return; }
    additions.forEach(url => current.seen.add(url));
    // Bounded heartbeat lets the observer stop if the worker rejected or lost its session.
    window.clearTimeout(pulseTimer);
    pulseTimer = window.setTimeout(() => { void scan(); }, 10000);
  } catch { if (collection === current) stopCollection(); }
}
chrome.runtime.onMessage.addListener((message, _sender, respond) => {
  if (message?.type === "collection-stop") {
    if (collection?.token === message.token) stopCollection();
    respond({ok: true});
  } else if (message?.type === "collection-start") {
    stopCollection();
    collection = {id: message.sessionId, token: message.token, seen: new Set(message.known ?? [])};
    observer = new MutationObserver(scheduleScan);
    observer.observe(document.documentElement, {subtree: true, childList: true, attributes: true,
      attributeFilter: ["src", "srcset", "sizes", "class", "style"]});
    document.addEventListener("load", scheduleScan, true);
    scheduleScan();
    respond({ok: true});
  }
});
window.addEventListener("pagehide", stopCollection);

// background から呼び出せるように window に登録
declare global {
  interface Window {
    extractImages: () => void;
  }
}

window.extractImages = extractImages;

// function未登録時の自動実行
extractImages();
