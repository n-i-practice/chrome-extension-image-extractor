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
let collection: {
  id: string;
  token: string;
  seen: Set<string>;
  scanning: boolean;
  dirty: boolean;
  nextScanAt: number;
} | null = null;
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
  if (!collection) return;
  collection.dirty = true;
  if (collection.scanning || scanTimer !== undefined) return;
  const delay = Math.max(300, collection.nextScanAt - performance.now());
  scanTimer = window.setTimeout(() => {
    scanTimer = undefined;
    void scan();
  }, delay);
}
async function scan(): Promise<void> {
  const current = collection;
  if (!current || current.scanning) return;
  current.scanning = true;
  current.dirty = false;
  window.clearTimeout(pulseTimer);
  const started = performance.now();
  try {
    const additions = collectImages().filter(url => !current.seen.has(url)).slice(0, 1500);
    // 全DOM走査は最低1秒空け、重いページでは走査時間の9倍以上休む。
    // 既存要素のclass/style変更も拾いながら、連続走査を抑える。
    const elapsed = performance.now() - started;
    current.nextScanAt = performance.now() + Math.max(1000, elapsed * 9);
    const response = await chrome.runtime.sendMessage({
      type: "collection-batch", sessionId: current.id,
      token: current.token, payload: additions,
    });
    if (collection !== current) return;
    if (!response?.enabled) {
      stopCollection();
      return;
    }
    additions.forEach(url => current.seen.add(url));
  } catch {
    if (collection === current) stopCollection();
  } finally {
    if (collection === current) {
      current.scanning = false;
      if (current.dirty) scheduleScan();
      // 停止・セッション消失の確認も兼ねる。変更がないときだけ10秒後に再確認。
      else pulseTimer = window.setTimeout(scheduleScan, 10000);
    }
  }
}
chrome.runtime.onMessage.addListener((message, _sender, respond) => {
  if (message?.type === "collection-stop") {
    if (collection?.token === message.token) stopCollection();
    respond({ok: true});
  } else if (message?.type === "collection-start") {
    stopCollection();
    collection = {id: message.sessionId, token: message.token, seen: new Set(message.known ?? []), scanning: false, dirty: false, nextScanAt: 0};
    observer = new MutationObserver(scheduleScan);
    observer.observe(document.documentElement, {subtree: true, childList: true, attributes: true,
      attributeFilter: ["src", "srcset", "sizes", "class", "style"]});
    document.addEventListener("load", scheduleScan, true);
    scheduleScan();
    respond({ok: true});
  }
});
window.addEventListener("pagehide", () => {
  const current = collection;
  stopCollection();
  if (!current) return;
  // URLだけが変わるSPA遷移では発火しない。元documentを離れるときに停止を通知する。
  try {
    void chrome.runtime.sendMessage({
      type: "collection-source-left", sessionId: current.id, token: current.token,
    }).catch(() => { /* 終了中のdocumentでは送信できない場合もある。 */ });
  } catch { /* 拡張の再読み込み等で実行コンテキストが失われた場合。 */ }
});

// background から呼び出せるように window に登録
declare global {
  interface Window {
    extractImages: () => void;
  }
}

window.extractImages = extractImages;

// function未登録時の自動実行
extractImages();
