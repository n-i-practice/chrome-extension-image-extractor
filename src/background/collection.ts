import { asFilterSettings } from "../shared/filter-settings";
import { MAX_SESSION_IMAGES } from "../shared/limits";
import { normalizeAndDedupeUrls } from "../shared/normalize-url";
import {
  collectionSessionKey,
  collectionIdFromKey,
  imagesSessionKey,
  viewerRefsSessionKey,
} from "../shared/session-keys";

export type CollectionState = {
  sourceTab: number;
  documentId?: string;
  enabled: boolean;
  token: string;
  initialized?: boolean;
  reason?: "off" | "source" | "limit" | "error" | "other";
};

export async function stopCollection(
  id: string,
  state: CollectionState,
  reason: CollectionState["reason"] = "off",
) {
  // 未開始・停止済みの一覧では、元ページへの停止通知は不要。
  if (state.enabled && state.token) {
    try {
      await chrome.tabs.sendMessage(state.sourceTab, {type: "collection-stop", token: state.token});
    } catch { /* 元ページが閉じられた場合も状態の更新を続ける。 */ }
  }
  const stopped = {...state, enabled: false, token: "", reason};
  await chrome.storage.session.set({[collectionSessionKey(id)]: stopped});
  return stopped;
}

export function installCollection(queue: <T>(op: () => Promise<T>) => Promise<T>) {
  chrome.runtime.onMessage.addListener((message, sender, respond) => {
    if (!["collection-init", "collection-toggle", "collection-batch", "collection-source-left"].includes(message?.type)) return;
    void queue(async () => {
      const id = message.sessionId;
      if (typeof id !== "string") return {enabled: false};
      const key = collectionSessionKey(id);
      const imageKey = imagesSessionKey(id);
      const refsKey = viewerRefsSessionKey(id);
      const data = await chrome.storage.session.get([key, imageKey, refsKey]);
      let state = data[key] as CollectionState | undefined;
      if (!state || !Array.isArray(data[imageKey])) return {enabled: false, reason: "source"};
      const images = data[imageKey] as string[];
      const refs = data[refsKey];
      const viewerRefs = Array.isArray(refs) ? refs : [];
      if (message.type === "collection-toggle" || message.type === "collection-init") {
        if (!sender.url?.startsWith(chrome.runtime.getURL("viewer/viewer.html")) ||
            !viewerRefs.includes(sender.tab?.id)) return {enabled: false, reason: "error"};
        let enabled = message.enabled === true;
        if (message.type === "collection-init") {
          if (state.initialized || state.enabled || state.reason) return state;
          const {filterSettings} = await chrome.storage.local.get("filterSettings");
          enabled = asFilterSettings(filterSettings).continuousCollection === true;
        }
        // 自動停止後に複製Viewerから遅れて届いたOFFで停止理由を消さない。
        if (!enabled && !state.enabled && state.reason) return state;
        state = {...state, initialized: true};
        await chrome.storage.session.set({[key]: state});
        if (!enabled) return stopCollection(id, state);
        if (state.reason === "source") return state;
        if (images.length >= MAX_SESSION_IMAGES) return stopCollection(id, state, "limit");
        // 同じ元ページを監視する別の一覧を停止してから開始する。
        const all = await chrome.storage.session.get(null);
        for (const [otherKey, other] of Object.entries(all)) {
          const value = other as CollectionState;
          const otherId = collectionIdFromKey(otherKey);
          if (otherId !== null && otherKey !== key && value.enabled && value.sourceTab === state.sourceTab) {
            await stopCollection(otherId, value, "other");
          }
        }
        const next = {...state, enabled: true, token: crypto.randomUUID(), reason: undefined};
        await chrome.storage.session.set({[key]: next});
        try {
          const reply = await chrome.tabs.sendMessage(state.sourceTab,
            {type: "collection-start", sessionId: id, token: next.token, known: images},
            state.documentId ? {documentId: state.documentId} : undefined);
          if (!reply?.ok) throw new Error("Source unavailable");
          return next;
        } catch {
          return stopCollection(id, next, "source");
        }
      }
      // 停止前の配信や、別のタブ・ドキュメントからの配信は拒否する。
      if (
        !state.enabled || message.token !== state.token ||
        sender.tab?.id !== state.sourceTab ||
        (state.documentId && sender.documentId !== state.documentId)
      ) {
        return {enabled: false};
      }
      if (message.type === "collection-source-left") {
        return stopCollection(id, state, "source");
      }
      if (!viewerRefs.length) return stopCollection(id, state);
      const payload = Array.isArray(message.payload) ? message.payload.filter((v: unknown) => typeof v === "string").slice(0, MAX_SESSION_IMAGES) : [];
      const merged = normalizeAndDedupeUrls([...images, ...payload]).slice(0, MAX_SESSION_IMAGES);
      try {
        if (merged.length !== images.length) await chrome.storage.session.set({[imageKey]: merged});
      } catch {
        return stopCollection(id, state, "error");
      }
      if (merged.length >= MAX_SESSION_IMAGES) return stopCollection(id, state, "limit");
      return state;
    }).then(respond).catch(() => respond({enabled: false, reason: "error"}));
    return true;
  });
  const stopSource = (tabId: number) => {
    void queue(async () => {
      const all = await chrome.storage.session.get(null);
      for (const [key, value] of Object.entries(all)) {
        const state = value as CollectionState;
        const id = collectionIdFromKey(key);
        if (id !== null && state.sourceTab === tabId) {
          await stopCollection(id, state, "source");
        }
      }
    }).catch(console.error);
  };
  chrome.tabs.onRemoved.addListener(stopSource);
  chrome.tabs.onReplaced.addListener((_added, removed) => stopSource(removed));
  chrome.tabs.onUpdated?.addListener((tabId, change) => {
    if (change.status !== "loading" && change.status !== "complete") return;
    void queue(async () => {
      const all = await chrome.storage.session.get(null);
      for (const [key, value] of Object.entries(all)) {
        const state = value as CollectionState;
        const id = collectionIdFromKey(key);
        if (id === null || state.sourceTab !== tabId || state.reason === "source") continue;
        // 履歴キャッシュ内の旧documentは応答が止まることがあるため、
        // 現在のメインフレームに軽い確認処理を実行してdocumentIdを比較する。
        // SPAのURL変更では同じID、再読み込み・実移動では別IDになる。
        try {
          if (!state.documentId) throw new Error("Source document unknown");
          const frames = await chrome.scripting.executeScript({
            target: {tabId, frameIds: [0]},
            injectImmediately: true,
            func: () => true,
          });
          if (frames[0]?.documentId !== state.documentId) {
            throw new Error("Source document changed");
          }
        } catch {
          await stopCollection(id, state, "source");
        }
      }
    }).catch(console.error);
  });
}
