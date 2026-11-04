/**
 * 実際の background を独立した VM で起動する Chrome API のテスト用実装。
 * storage は値を複製し、各 API を非同期にすることで参照共有や同期実行による
 * 偽の成功を避ける。検証は公開イベントと保存結果に対して行う。
 */
const vm = require("node:vm");
const path = require("node:path");
const { randomUUID } = require("node:crypto");
const { setImmediate: nextTurn } = require("node:timers/promises");
const { buildSync } = require("esbuild");

const backgroundCode = buildSync({
  entryPoints: [path.resolve(__dirname, "../../src/background/background.ts")],
  bundle: true,
  write: false,
  format: "cjs",
  platform: "browser",
  target: "es2022",
}).outputFiles[0].text;

function createEvent() {
  const listeners = [];
  return {
    addListener(listener) {
      listeners.push(listener);
    },
    emit(...args) {
      for (const listener of listeners) listener(...args);
    },
  };
}

function createBackgroundHarness({ closeDuringCreate = false, activeTab = true, hasExtractor = false, savedFilters } = {}) {
  const storage = {};
  const sourceDocuments = new Map();
  const tabs = new Map();
  const createdTabs = [];
  const messages = [];
  const documentChecks = [];
  const errors = [];
  const failures = new Map();
  function failNext(api) { failures.set(api, (failures.get(api) ?? 0) + 1); }
  function maybeFail(api) {
    const remaining = failures.get(api) ?? 0;
    if (remaining) {
      failures.set(api, remaining - 1);
      throw new Error("Simulated failure: " + api);
    }
  }
  let nextTabId = 1;
  let pendingCalls = 0;
  let completedCalls = 0;
  let events;

  // API ごとにイベントループを進め、get と set の間で別イベントが動けるようにする。
  async function apiCall(operation) {
    pendingCalls++;
    try {
      await nextTurn();
      return await operation();
    } finally {
      pendingCalls--;
      completedCalls++;
    }
  }

  function closeTabs(ids) {
    for (const id of ids) {
      tabs.delete(id);
      events.removed.emit(id, { isWindowClosing: ids.length > 1 });
    }
  }

  function startWorker() {
    events = {
      clicked: createEvent(),
      message: createEvent(),
      removed: createEvent(),
      replaced: createEvent(),
      updated: createEvent(),
    };
    const chrome = {
      action: { onClicked: events.clicked },
      runtime: {
        onMessage: events.message,
        getURL: (file) => "chrome-extension://test-extension/" + file,
      },
      storage: {
        local: {get: async () => ({filterSettings: savedFilters})},
        session: {
          get: (keys) => apiCall(() => {
            const requested = typeof keys === "string" ? [keys] : keys;
            if (requested?.some(key => key.startsWith("viewerRefs:"))) maybeFail("viewerRefs.get");
            if (keys == null) return structuredClone(storage);
            const result = {};
            for (const key of typeof keys === "string" ? [keys] : keys) {
              if (Object.hasOwn(storage, key)) result[key] = storage[key];
            }
            return structuredClone(result);
          }),
          set: (values) => {
            const copy = structuredClone(values);
            return apiCall(() => {
              if (Object.keys(copy).some(key => key.startsWith("images:"))) maybeFail("images.save");
              if (Object.keys(copy).some(key => key.startsWith("viewerRefs:"))) maybeFail("viewerRefs.save");
              Object.assign(storage, copy);
            });
          },
          remove: (keys) => apiCall(() => {
            for (const key of typeof keys === "string" ? [keys] : keys) {
              delete storage[key];
            }
          }),
        },
      },
      scripting: {
        executeScript: options => apiCall(() => {
          if (options.injectImmediately) {
            documentChecks.push(structuredClone(options.target));
            maybeFail("script.document");
            const documentId = sourceDocuments.get(options.target.tabId);
            return documentId ? [{documentId, result: true}] : [];
          }
          const isCheck = options.func?.toString().includes("typeof");
          maybeFail(isCheck ? "script.check" : "script.extract");
          return isCheck ? [{ result: hasExtractor }] : [];
        }),
      },
      tabs: {
        query: () => apiCall(() => {
          maybeFail("tabs.query");
          return activeTab ? [{ id: 10000 }] : [];
        }),
        onRemoved: events.removed,
        onReplaced: events.replaced,
        onUpdated: events.updated,
        create: (options) => apiCall(async () => {
          maybeFail("tabs.create");
          const tab = { id: nextTabId++, ...structuredClone(options) };
          tabs.set(tab.id, tab);
          createdTabs.push(tab);
          if (closeDuringCreate) {
            closeTabs([tab.id]);
            // 対応表の登録より先に onRemoved が実行される順序を作る。
            await nextTurn();
          }
          return structuredClone(tab);
        }),
        get: (id) => apiCall(() => {
          if (!tabs.has(id)) throw new Error("No tab with id: " + id);
          return structuredClone(tabs.get(id));
        }),
        sendMessage: (tabId, message, options) => apiCall(() => {
          maybeFail("tabs.sendMessage");
          messages.push(structuredClone({ tabId, message, options }));
          return {ok: true};
        }),
      },
    };

    vm.runInNewContext(backgroundCode, {
      module: { exports: {} },
      chrome,
      URL,
      crypto: { randomUUID },
      console: { log() {}, warn() {}, error(...args) { errors.push(args.map(String).join(" ")); } },
    });
  }

  /**
   * 未完了の API と、その結果から続くマイクロタスクが落ち着くまで待つ。
   * 固定ミリ秒の sleep は使わない。待機上限に達したらテストを失敗させる。
   */
  async function settle() {
    for (let turn = 0; turn < 200; turn++) {
      const previous = completedCalls;
      await nextTurn();
      if (pendingCalls !== 0 || previous !== completedCalls) continue;
      await nextTurn();
      if (pendingCalls === 0 && previous === completedCalls) return;
    }
    throw new Error("Background did not settle within 200 event-loop turns");
  }

  startWorker();
  return {
    settle,
    failNext,
    clickAction: () => events.clicked.emit(),
    sent: () => structuredClone(messages),
    documentChecks: () => structuredClone(documentChecks),
    errors: () => [...errors],
    closeTabs,
    replaceTab(removed) {
      tabs.delete(removed);
      events.replaced.emit(nextTabId++, removed);
    },
    snapshot: () => structuredClone(storage),
    created: () => structuredClone(createdTabs),
    request(message, sender) { return new Promise(resolve => events.message.emit(message, sender, resolve)); },
    navigate(tabId) {
      sourceDocuments.set(tabId, "navigated-document");
      events.updated.emit(tabId, {status: "loading"});
      events.updated.emit(tabId, {status: "complete"});
    },
    sameDocumentNavigation(tabId) {
      events.updated.emit(tabId, {status: "loading"});
      events.updated.emit(tabId, {status: "complete"});
    },
    beginNavigation(tabId) { events.updated.emit(tabId, {status: "loading"}); },
    changeViewerPage(tabId, url) {
      tabs.get(tabId).url = url;
      events.updated.emit(tabId, {status: "complete"});
    },
    finishNavigation(tabId) {
      sourceDocuments.set(tabId, "navigated-document");
      events.updated.emit(tabId, {status: "complete"});
    },
    extract(images, sender = {}) {
      if (sender.tab?.id != null && sender.documentId) {
        sourceDocuments.set(sender.tab.id, sender.documentId);
      }
      events.message.emit({ type: "image-urls", payload: images }, sender);
    },
    viewerOpened(tab) {
      const sessionId = new URL(tab.url).searchParams.get("id");
      events.message.emit({ type: "viewer-opened", sessionId }, { tab });
    },
    duplicate(tab) {
      const duplicate = { ...tab, id: nextTabId++ };
      tabs.set(duplicate.id, duplicate);
      return structuredClone(duplicate);
    },
    // Chrome の通常タブが閉じても、セッションを変更しないことを検証する。
    closeUnrelatedTab() {
      closeTabs([nextTabId++]);
    },
    async restartWorker() {
      await settle();
      startWorker();
    },
  };
}

module.exports = { createBackgroundHarness };
