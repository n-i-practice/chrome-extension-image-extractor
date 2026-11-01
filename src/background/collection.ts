import { MAX_SESSION_IMAGES } from "../shared/limits";
import { normalizeAndDedupeUrls } from "../shared/normalize-url";
import { imagesSessionKey, viewerRefsSessionKey } from "../shared/session-keys";

export type CollectionState = { sourceTab: number; documentId?: string; enabled: boolean; token: string;
  initialized?: boolean; reason?: "off" | "source" | "limit" | "error" | "other" };
export const collectionKey = (id: string) => `collection:${id}`;

export async function stopCollection(id: string, state: CollectionState, reason: CollectionState["reason"] = "off") {
  try { await chrome.tabs.sendMessage(state.sourceTab, {type: "collection-stop", token: state.token}); } catch { /* source closed */ }
  const stopped = {...state, enabled: false, token: "", reason};
  await chrome.storage.session.set({[collectionKey(id)]: stopped});
  return stopped;
}

export function installCollection(queue: <T>(op: () => Promise<T>) => Promise<T>) {
  chrome.runtime.onMessage.addListener((message, sender, respond) => {
    if (!["collection-init", "collection-toggle", "collection-batch"].includes(message?.type)) return;
    void queue(async () => {
      const id = message.sessionId;
      if (typeof id !== "string") return {enabled: false};
      const key = collectionKey(id);
      const imageKey = imagesSessionKey(id);
      const refsKey = viewerRefsSessionKey(id);
      const data = await chrome.storage.session.get([key, imageKey, refsKey]);
      let state = data[key] as CollectionState | undefined;
      if (!state || !Array.isArray(data[imageKey])) return {enabled: false, reason: "source"};
      const images = data[imageKey] as string[];
      if (message.type === "collection-toggle" || message.type === "collection-init") {
        if (!sender.url?.startsWith(chrome.runtime.getURL("viewer/viewer.html")) ||
            !data[refsKey]?.includes(sender.tab?.id)) return {enabled: false, reason: "error"};
        let enabled = message.enabled === true;
        if (message.type === "collection-init") {
          if (state.initialized || state.enabled || state.reason) return state;
          const {filterSettings} = await chrome.storage.local.get("filterSettings");
          enabled = filterSettings?.continuousCollection === true;
        }
        state = {...state, initialized: true};
        await chrome.storage.session.set({[key]: state});
        if (!enabled) return stopCollection(id, state);
        if (state.reason === "source") return state;
        if (images.length >= MAX_SESSION_IMAGES) return stopCollection(id, state, "limit");
        // Stop another list collecting the same source before starting this one.
        const all = await chrome.storage.session.get(null);
        for (const [otherKey, other] of Object.entries(all)) {
          const value = other as CollectionState;
          if (otherKey.startsWith("collection:") && otherKey !== key && value.enabled && value.sourceTab === state.sourceTab)
            await stopCollection(otherKey.slice(11), value, "other");
        }
        const next = {...state, enabled: true, token: crypto.randomUUID(), reason: undefined};
        await chrome.storage.session.set({[key]: next});
        try {
          const reply = await chrome.tabs.sendMessage(state.sourceTab,
            {type: "collection-start", sessionId: id, token: next.token, known: images},
            state.documentId ? {documentId: state.documentId} : undefined);
          if (!reply?.ok) throw new Error("Source unavailable");
          return next;
        } catch { return stopCollection(id, next, "source"); }
      }
      if (!state.enabled || message.token !== state.token || sender.tab?.id !== state.sourceTab ||
          (state.documentId && sender.documentId !== state.documentId)) return {enabled: false};
      if (!data[refsKey]?.length) return stopCollection(id, state);
      const payload = Array.isArray(message.payload) ? message.payload.filter((v: unknown) => typeof v === "string").slice(0, MAX_SESSION_IMAGES) : [];
      const merged = normalizeAndDedupeUrls([...images, ...payload]).slice(0, MAX_SESSION_IMAGES);
      try {
        if (merged.length !== images.length) await chrome.storage.session.set({[imageKey]: merged});
      } catch { return stopCollection(id, state, "error"); }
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
        if (key.startsWith("collection:") && state.sourceTab === tabId)
          await stopCollection(key.slice(11), state, "source");
      }
    }).catch(console.error);
  };
  chrome.tabs.onRemoved.addListener(stopSource);
  chrome.tabs.onUpdated?.addListener((tabId, change) => {
    if (change.status === "loading") stopSource(tabId);
  });
}
