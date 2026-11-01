export type Locale = "en" | "ja";

export type MessageParams = Record<string, string | number>;

/** 辞書キーは en.ts のキーを正とする */
export type MessageKey =
  | "collection.label"
  | "collection.on"
  | "collection.off"
  | "collection.source"
  | "collection.limit"
  | "collection.error"
  | "collection.other"
  | "collection.unavailable"
  | "page.title"
  | "support.link"
  | "filter.minSizeTitle"
  | "filter.width"
  | "filter.height"
  | "filter.save"
  | "filter.saved"
  | "filter.saveFailed"
  | "filter.loadFailed"
  | "filter.apply"
  | "filter.clear"
  | "filter.extTitle"
  | "filter.hideSvg"
  | "filter.hideGif"
  | "status.imageCount"
  | "status.noImages"
  | "status.visibleCount"
  | "status.loadingCount"
  | "status.failedCount"
  | "status.filteredCount"
  | "status.filterActive"
  | "status.truncated"
  | "status.fallbackDelivery"
  | "status.extractFailed"
  | "status.loadFailed"
  | "lang.label"
  | "lang.en"
  | "lang.ja"
  | "modal.close"
  | "modal.zoomIn"
  | "modal.zoomOut"
  | "modal.prev"
  | "modal.next";

export type Messages = Record<MessageKey, string>;
