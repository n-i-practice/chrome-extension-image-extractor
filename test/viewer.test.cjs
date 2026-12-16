/**
 * 第2段階: Viewer の公開 DOM 操作に対する回帰テスト。
 * 内部変数には触らず、表示クラス・画像 URL・位置・フォーカスで結果を確認する。
 */
const test = require("node:test");
const assert = require("node:assert/strict");
const { createViewerHarness, IMAGES } = require("./helpers/viewer-harness.cjs");

const hidden = el => el.classList.contains("hidden");
const original = h => h.img.classList.contains("original");
const src = h => h.img.getAttribute("src");

function assertClosed(h) {
  assert.ok(hidden(h.el("modal")));
  assert.equal(src(h), null);
  assert.equal(h.img.style.visibility, "hidden");
  assert.equal(h.img.onload, null);
  assert.equal(h.img.onerror, null);
  for (const el of h.document.body.children) assert.equal(el.hasAttribute("inert"), false);
}

test("カードのサムネ・メタ行から開き、背景を inert にして閉じるボタンへフォーカスする", async t => {
  const h = await createViewerHarness(t);
  for (const [index, selector] of [".thumb", ".item-meta"].entries()) {
    h.cards[index].querySelector(selector).click();
    assert.equal(hidden(h.el("modal")), false);
    assert.equal(src(h), IMAGES[index].src);
    assert.equal(h.document.activeElement, h.el("close-btn"));
    for (const el of h.document.body.children) {
      assert.equal(el.hasAttribute("inert"), el !== h.el("modal") && el !== h.el("download-status"));
    }
    assert.equal(h.img.style.visibility, "hidden");
    assert.ok(hidden(h.el("zoom-btn")));
    h.loadModal();
    assert.equal(h.img.style.visibility, "visible");
    assert.equal(hidden(h.el("zoom-btn")), false);
    h.el("close-btn").click();
    assertClosed(h);
  }
});

test("一覧のダウンロードは対象の画像だけを保存し、カードを開かない", async t => {
  const h = await createViewerHarness(t);
  const actions = [];
  h.window.chrome.permissions = {
    async request({ permissions }) {
      actions.push(permissions.join());
      return true;
    },
  };
  h.window.chrome.downloads = {
    async download({ url, conflictAction }) {
      actions.push([url, conflictAction]);
    },
  };
  const button = h.cards[1].querySelector(".item-download");
  button.focus();
  assert.equal(h.document.activeElement, button);
  assert.equal(button.title, "Download this image");
  assert.equal(button.getAttribute("aria-label"), button.title);
  button.querySelector("path").dispatchEvent(new h.window.MouseEvent("click", { bubbles: true }));
  await h.settle();
  assert.deepEqual(actions, ["downloads", [IMAGES[1].src, "uniquify"]]);
  assert.ok(hidden(h.el("modal")));
  assert.equal(h.document.activeElement, button);

  const locale = h.el("locale-select");
  locale.value = "ja";
  locale.dispatchEvent(new h.window.Event("change"));
  await h.settle();
  assert.equal(button.title, "この画像をダウンロード");
  assert.equal(h.el("modal-download").getAttribute("aria-label"), button.title);
});

test("拡大・原寸のダウンロードは押した時点の画像を保存する", async t => {
  const h = await createViewerHarness(t);
  const downloaded = [];
  let allowDownloads;
  const permissionResult = new Promise(resolve => { allowDownloads = resolve; });
  h.window.chrome.permissions = { request: () => permissionResult };
  h.window.chrome.downloads = { async download({ url }) { downloaded.push(url); } };
  const button = h.el("modal-download");

  h.open(0, { load: false });
  assert.equal(button.disabled, true);
  button.click();
  h.loadModal();
  assert.equal(button.disabled, false);
  button.click();
  button.click(); // 確認中の連打
  h.el("next-btn").click();
  assert.equal(button.disabled, true);
  allowDownloads(true);
  await h.settle();
  assert.deepEqual(downloaded, [IMAGES[0].src]);

  h.loadModal();
  h.imageClick();
  h.drag(-40, -20);
  const position = [h.img.style.left, h.img.style.top];
  button.click();
  await h.settle();
  assert.deepEqual(downloaded, [IMAGES[0].src, IMAGES[1].src]);
  assert.ok(original(h));
  assert.deepEqual([h.img.style.left, h.img.style.top], position);
});

test("ダウンロードの権限拒否と開始失敗を表示し、再試行できる", async t => {
  const h = await createViewerHarness(t);
  let allow = false;
  let fail = true;
  let attempts = 0;
  h.window.chrome.permissions = { async request() { return allow; } };
  h.window.chrome.downloads = {
    async download() {
      attempts++;
      if (fail) throw new Error("Download blocked");
    },
  };
  h.open();
  const button = h.el("modal-download");
  const status = h.el("download-status");
  button.click();
  await h.settle();
  assert.equal(attempts, 0);
  assert.equal(status.textContent, "Allow downloads in Chrome to save this image.");
  assert.equal(status.hasAttribute("inert"), false);

  allow = true;
  button.click();
  await h.settle();
  assert.equal(status.textContent, "Could not start the image download.");
  fail = false;
  button.click();
  await h.settle();
  assert.equal(attempts, 2);
  assert.equal(status.textContent, "");
  assert.equal(src(h), IMAGES[0].src);
});

test("カード・拡大・原寸で選択を共有し、チェック操作は画像の表示状態を変えない", async t => {
  const h = await createViewerHarness(t);
  const first = h.cards[0].querySelector(".item-select input");
  const modal = h.el("modal-select");
  assert.equal(h.el("download-selected").disabled, true);
  first.parentElement.click();
  assert.ok(hidden(h.el("modal")));
  assert.equal(h.el("selection-count").textContent, "1 selected");
  h.open(0, { load: false });
  assert.ok(modal.disabled);
  h.loadModal();
  assert.ok(modal.checked);
  modal.click();
  assert.equal(first.checked, false);
  modal.focus();
  h.key("ArrowRight");
  h.loadModal();
  assert.equal(src(h), IMAGES[1].src);
  h.imageClick();
  h.drag(-70, -30);
  const position = [h.img.style.left, h.img.style.top];
  modal.click();
  assert.ok(original(h));
  assert.deepEqual([h.img.style.left, h.img.style.top], position);
  h.key("Escape");
  assert.ok(h.cards[1].querySelector("input").checked);
  h.el("locale-select").value = "ja";
  h.el("locale-select").dispatchEvent(new h.window.Event("change"));
  await h.settle();
  assert.equal(h.el("selection-count").textContent, "1枚選択中");
  assert.equal(first.title, "この画像を選択");
  assert.equal(modal.getAttribute("aria-label"), first.title);
  h.el("clear-selection").click();
  assert.ok(h.el("download-selected").disabled);
  assert.equal(h.cards[1].querySelector("input").checked, false);
});

test("全選択は読み込み済みの表示画像に限り、非表示・失敗・追記後に選択を増やさない", async t => {
  const images = [...IMAGES, { ...IMAGES[0], src: "https://example.test/vector.svg" }];
  const h = await createViewerHarness(t, { images, autoLoad: false });
  const checked = () => h.cards.map(card => card.querySelector("input").checked);
  assert.ok(h.el("select-all").disabled);
  h.loadThumbnail(0);
  h.loadThumbnail(2);
  h.loadThumbnail(3);
  h.el("min-width").value = "1000";
  h.el("apply-size-filter").click();
  h.el("select-all").click();
  assert.deepEqual(checked(), [true, false, false, true]);
  h.loadThumbnail(1);
  assert.equal(h.el("select-all").disabled, false);
  h.el("clear-size-filter").click();
  h.el("apply-size-filter").click();
  assert.deepEqual(checked(), [true, false, false, true]);
  h.el("select-all").click();
  h.el("filter-svg").click();
  h.el("filter-svg").click();
  h.el("min-width").value = "1000";
  h.el("apply-size-filter").click();
  h.el("clear-size-filter").click();
  h.el("apply-size-filter").click();
  assert.deepEqual(checked(), [true, true, false, false]);
  h.failThumbnail(0);
  assert.equal(h.el("selection-count").textContent, "1 selected");
  h.el("select-all").click();
  images.push({ ...IMAGES[0], src: "https://example.test/added.png" });
  await h.collectionUpdate(images.map(image => image.src));
  h.loadThumbnail(3);
  assert.deepEqual(checked(), [true, true, true, false]);
  assert.equal(h.el("selection-count").textContent, "3 selected");
});

function captureZip(h) {
  // jsdom にないストリームと Blob の読み出しは Node の Web API で補う。
  Object.assign(h.window, { Blob, Response, ReadableStream, TextEncoder, TextDecoder, AbortSignal, Uint8Array });
  const blobs = [];
  const downloads = [];
  const revoked = [];
  h.window.URL.createObjectURL = blob => {
    blobs.push(blob);
    return "blob:zip-" + blobs.length;
  };
  h.window.URL.revokeObjectURL = url => revoked.push(url);
  h.window.chrome.downloads = { async download(options) { downloads.push({ ...options }); } };
  return { blobs, downloads, revoked };
}

test("一括保存は選択中の配信先だけを要求し、押した時点の対象を一覧順のZIPにまとめる", async t => {
  const images = [
    { ...IMAGES[0], src: "https://cdn.test:8443/a/photo.png?size=1" },
    { ...IMAGES[1], src: "https://other.test/skip.png" },
    { ...IMAGES[2], src: "https://cdn.test/b/photo.png?size=2" },
  ];
  const h = await createViewerHarness(t, { images });
  const { blobs, downloads, revoked } = captureZip(h);
  const requests = [];
  const fetched = [];
  let grant;
  h.window.chrome.permissions = {
    request({ permissions, origins }) {
      requests.push([...permissions, ...origins]);
      return new Promise(resolve => { grant = resolve; });
    },
  };
  h.window.fetch = async url => {
    fetched.push(url);
    return new Response("bytes-" + fetched.length, { headers: { "Content-Type": "image/png" } });
  };
  h.cards[2].querySelector("input").click();
  h.cards[0].querySelector("input").click();
  assert.ok(h.el("zip-numbering").checked);
  const save = h.el("download-selected");
  save.click();
  save.click();
  h.el("zip-numbering").click(); // 許可待ち中の変更は次回の保存から反映する。
  h.el("select-all").click();
  assert.ok(save.disabled);
  assert.deepEqual(requests, [["downloads", "https://cdn.test/*"]]);
  assert.deepEqual(fetched, []);
  grant(true);
  await t.waitFor(() => assert.equal(save.disabled, false));
  assert.deepEqual(fetched, [images[0].src, images[2].src]);
  assert.deepEqual(downloads, [{ url: "blob:zip-1", filename: "Image Extractor.zip", conflictAction: "uniquify" }]);
  assert.deepEqual(revoked, ["blob:zip-1"]);
  assert.equal(blobs[0].type, "application/zip");
  const data = Buffer.from(await blobs[0].arrayBuffer());
  assert.equal(data.readUInt32LE(0), 0x04034b50);
  assert.ok(data.includes("0001_photo.pngbytes-1"));
  assert.ok(data.includes("0002_photo.pngbytes-2"));
  assert.equal(save.disabled, false);
  assert.match(h.el("download-status").textContent, /Images included: 2/);
});

test("連番を外すと同名の画像だけを区別し、言語変更と再保存でも設定を維持する", async t => {
  const names = ["photo", "photo%20(1)", "photo", "PHOTO", "CON", "normal"];
  const images = names.map((name, i) => ({
    ...IMAGES[0], src: "https://cdn.test/" + name + ".png?id=" + i,
  }));
  const h = await createViewerHarness(t, { images });
  const { blobs } = captureZip(h);
  h.window.chrome.permissions = { async request() { return true; } };
  h.window.fetch = async url => new Response("id-" + new URL(url).searchParams.get("id"), {
    headers: { "Content-Type": "image/png" },
  });
  const numbering = h.el("zip-numbering");
  assert.equal(numbering.labels[0].textContent.trim(), "Number files");
  numbering.labels[0].click();
  h.el("locale-select").value = "ja";
  h.el("locale-select").dispatchEvent(new h.window.Event("change"));
  await h.settle();
  assert.equal(numbering.labels[0].textContent.trim(), "連番を付ける");
  assert.equal(numbering.checked, false);
  h.el("select-all").click();
  const save = h.el("download-selected");
  for (let i = 0; i < 2; i++) {
    save.click();
    await t.waitFor(() => assert.equal(save.disabled, false));
    const data = Buffer.from(await blobs[i].arrayBuffer());
    const expected = ["photo", "photo (1)", "photo (2)", "PHOTO (3)", "_CON", "normal"];
    expected.forEach((stem, index) => assert.ok(data.includes(stem + ".pngid-" + index)));
    assert.ok(!data.includes("0001_"));
  }
  numbering.click();
  save.click();
  await t.waitFor(() => assert.equal(save.disabled, false));
  assert.ok(Buffer.from(await blobs[2].arrayBuffer()).includes("0001_photo.pngid-0"));
});

test("連番オフのZIPはギリシャ文字の大小と合成文字の表記違いを区別して格納する", async t => {
  const names = ["ΟΣ-1", "οσ-1", "οσ-1 (1)", "Ος-1", "が", "か\u3099", "ß", "ẞ"];
  const images = names.map((name, index) => ({
    ...IMAGES[0], src: "https://cdn.test/" + encodeURIComponent(name) + ".png?id=" + index,
  }));
  const h = await createViewerHarness(t, { images });
  const { blobs } = captureZip(h);
  h.window.chrome.permissions = { async request() { return true; } };
  h.window.fetch = async url => new Response("id-" + new URL(url).searchParams.get("id"), {
    headers: { "Content-Type": "image/png" },
  });
  h.el("zip-numbering").click();
  h.el("select-all").click();
  const save = h.el("download-selected");
  save.click();
  await t.waitFor(() => assert.equal(save.disabled, false));
  const data = Buffer.from(await blobs[0].arrayBuffer());
  const expected = ["ΟΣ-1", "οσ-1 (1)", "οσ-1 (1) (1)", "Ος-1 (2)", "が", "か\u3099 (1)", "ß", "ẞ (1)"];
  expected.forEach((stem, index) => assert.ok(data.includes(stem + ".pngid-" + index), stem));
});

test("ZIP保存は許可拒否後に再試行でき、取得失敗を除外し、安全な名前で残りを格納する", async t => {
  const images = [
    { ...IMAGES[0], src: "https://cdn.test/..%2F%E7%94%BB%E5%83%8F.exe?secret=123" },
    IMAGES[1],
    { ...IMAGES[2], src: "data:image/png;base64,YQ==" },
  ];
  const h = await createViewerHarness(t, { images });
  const { blobs, downloads } = captureZip(h);
  let allow = false;
  const attempts = [];
  h.window.chrome.permissions = { async request() { return allow; } };
  h.window.fetch = async url => {
    attempts.push(url);
    if (url === images[1].src) throw new Error("offline");
    return new Response("data", { headers: { "Content-Type": "image/png" } });
  };
  h.el("select-all").click();
  h.el("download-selected").click();
  await h.settle();
  assert.deepEqual(attempts, []);
  assert.match(h.el("download-status").textContent, /Allow downloads/);
  allow = true;
  h.el("download-selected").click();
  await t.waitFor(() => assert.equal(h.el("download-selected").disabled, false));
  assert.deepEqual(attempts, images.map(image => image.src));
  assert.equal(downloads.length, 1);
  const data = Buffer.from(await blobs[0].arrayBuffer());
  assert.ok(data.includes("0001__画像.png"));
  assert.ok(data.includes("0003_image.png"));
  assert.ok(!data.includes("secret"));
  assert.ok(!data.includes("0002_"));
  assert.match(h.el("download-status").textContent, /Images included: 2. Could not retrieve: 1/);
  assert.equal(h.el("selection-count").textContent, "3 selected");
});

test("全件失敗時は空のZIPを保存せず、1枚でもZIP保存し、開始失敗時にURLを解放する", async t => {
  const h = await createViewerHarness(t);
  const { blobs, downloads, revoked } = captureZip(h);
  h.window.chrome.permissions = { async request() { return true; } };
  h.window.fetch = async url => {
    if (url === IMAGES[0].src) return new Response("error", { status: 403 });
    if (url === IMAGES[1].src) return new Response("login", { headers: { "Content-Type": "text/html" } });
    return new Response(null);
  };
  h.el("select-all").click();
  const save = h.el("download-selected");
  save.click();
  await t.waitFor(() => assert.equal(save.disabled, false));
  assert.equal(downloads.length, 0);
  assert.equal(blobs.length, 0);
  assert.match(h.el("download-status").textContent, /Could not retrieve any images/);
  h.el("clear-selection").click();
  h.cards[0].querySelector("input").click();
  h.window.fetch = async () => new Response("one", { headers: { "Content-Type": "image/webp" } });
  h.window.chrome.downloads.download = async () => { throw new Error("blocked"); };
  save.click();
  await t.waitFor(() => assert.equal(save.disabled, false));
  assert.equal(blobs.length, 1);
  assert.deepEqual(revoked, ["blob:zip-1"]);
  assert.match(h.el("download-status").textContent, /Could not create the ZIP/);
  assert.equal(save.disabled, false);
});

test("キャッシュ済み画像は load を待たずに表示とズーム操作を有効にする", async t => {
  const h = await createViewerHarness(t, { cached: true });
  h.open(0, { load: false });
  assert.equal(h.img.style.visibility, "visible");
  assert.equal(hidden(h.el("zoom-btn")), false);
  h.imageClick();
  assert.ok(original(h));
});

for (const control of ["image", "button"]) {
  test(control + " のクリックで拡大と原寸を往復できる", async t => {
    const h = await createViewerHarness(t);
    h.open();
    const click = () => control === "image" ? h.imageClick() : h.el("zoom-btn").click();
    click();
    assert.ok(original(h));
    assert.equal(hidden(h.el("modal")), false);
    assert.equal(h.img.style.left, "-300px");
    assert.equal(h.img.style.top, "-200px");
    assert.equal(h.el("zoom-out-icon").style.display, "block");
    click();
    assert.equal(original(h), false);
    assert.equal(h.img.style.left, "0px");
    assert.equal(h.img.style.top, "0px");
    assert.ok(h.img.classList.contains("can-zoom-in"));
    assert.equal(h.el("zoom-in-icon").style.display, "block");
  });
}

test("画面内に収まる画像は原寸ボタンを隠し、画像クリックでも切り替えない", async t => {
  const h = await createViewerHarness(t);
  h.open(2);
  assert.ok(hidden(h.el("zoom-btn")));
  assert.equal(h.img.classList.contains("can-zoom-in"), false);
  h.imageClick();
  assert.equal(original(h), false);
});

for (const mode of ["zoom", "original"]) {
  test(mode + " で 4px 以上ドラッグした直後の click は表示を切り替えない", async t => {
    const h = await createViewerHarness(t);
    h.open();
    if (mode === "original") h.imageClick();
    for (const [dx, dy] of [[4, 0], [0, -4]]) {
      h.drag(dx, dy);
      assert.equal(original(h), mode === "original");
      assert.equal(h.img.classList.contains("dragging"), false);
      assert.equal(h.img.classList.contains("drag-not-allowed"), false);
    }
    h.imageClick();
    assert.equal(original(h), mode !== "original", "次の通常クリックは抑止しない");
  });

  test(mode + " で 4px 未満の手ぶれはクリックとして扱う", async t => {
    const h = await createViewerHarness(t);
    h.open();
    if (mode === "original") h.imageClick();
    h.drag(3, -3);
    assert.equal(original(h), mode !== "original");
  });
}

test("原寸画像のパンは上下左右の端で止まる", async t => {
  const h = await createViewerHarness(t);
  h.open();
  h.imageClick();
  h.drag(2000, 2000);
  assert.equal(h.img.style.left, "0px");
  assert.equal(h.img.style.top, "0px");
  h.drag(-2000, -2000);
  assert.equal(h.img.style.left, "-600px");
  assert.equal(h.img.style.top, "-400px");
  assert.ok(original(h));
});

test("画面に収まる軸はパンせず、はみ出す軸だけ動かす", async t => {
  const h = await createViewerHarness(t, {
    images: [{ src: IMAGES[0].src, width: 1600, height: 500 }],
  });
  h.open();
  h.imageClick();
  h.drag(100, 100);
  assert.equal(h.img.style.left, "-200px");
  assert.equal(h.img.style.top, "150px");
});

test("左ボタン以外の押下ではドラッグを始めない", async t => {
  const h = await createViewerHarness(t);
  h.open();
  h.imageClick();
  for (const button of [1, 2]) {
    assert.equal(h.mouse(h.img, "mousedown", { button }).defaultPrevented, false);
    h.mouse(h.document, "mousemove", { clientX: 500 });
    h.mouse(h.document, "mouseup");
    assert.equal(h.img.style.left, "-300px");
    assert.equal(h.img.classList.contains("dragging"), false);
  }
});

test("矢印ボタンで前後移動し、先頭・末尾では対応する矢印を隠す", async t => {
  const h = await createViewerHarness(t);
  h.open();
  assert.ok(hidden(h.el("prev-btn")));
  assert.equal(hidden(h.el("next-btn")), false);
  h.el("next-btn").querySelector("svg").dispatchEvent(
    new h.window.MouseEvent("click", { bubbles: true }),
  );
  assert.equal(src(h), IMAGES[1].src);
  assert.equal(hidden(h.el("modal")), false);
  assert.equal(hidden(h.el("prev-btn")), false);
  assert.equal(hidden(h.el("next-btn")), false);
  h.el("next-btn").click();
  assert.equal(src(h), IMAGES[2].src);
  assert.ok(hidden(h.el("next-btn")));
  h.key("ArrowRight");
  assert.equal(src(h), IMAGES[2].src);
  h.el("prev-btn").click();
  assert.equal(src(h), IMAGES[1].src);
  h.key("ArrowLeft");
  h.key("ArrowLeft");
  assert.equal(src(h), IMAGES[0].src);
});

test("1枚だけの一覧では両矢印を隠し、左右キーでも画像を変えない", async t => {
  const h = await createViewerHarness(t, { images: [IMAGES[0]] });
  h.open();
  assert.ok(hidden(h.el("prev-btn")));
  assert.ok(hidden(h.el("next-btn")));
  h.key("ArrowLeft");
  h.key("ArrowRight");
  assert.equal(src(h), IMAGES[0].src);
});

test("読み込み待ち中も移動でき、原寸・ドラッグ状態と前画像の表示をリセットする", async t => {
  const h = await createViewerHarness(t);
  h.open();
  h.imageClick();
  h.mouse(h.img, "mousedown");
  h.mouse(h.document, "mousemove", { clientX: 150 });
  assert.ok(h.img.classList.contains("dragging"));
  assert.equal(h.key("ArrowRight").defaultPrevented, true);
  assert.equal(src(h), IMAGES[1].src);
  assert.equal(original(h), false);
  assert.equal(h.img.classList.contains("dragging"), false);
  assert.equal(h.img.style.visibility, "hidden");
  assert.ok(hidden(h.el("zoom-btn")));
  h.mouse(h.document, "mousemove", { clientX: 300 });
  assert.equal(h.img.style.left, "0px", "前画像のドラッグが続かない");
  h.key("ArrowRight");
  assert.equal(src(h), IMAGES[2].src);
  h.loadModal();
  assert.equal(h.img.style.visibility, "visible");
  assert.ok(hidden(h.el("zoom-btn")));
});

for (const modifier of ["altKey", "ctrlKey", "metaKey"]) {
  test(modifier + " 付き矢印キーは奪わない", async t => {
    const h = await createViewerHarness(t);
    h.open(1);
    for (const key of ["ArrowLeft", "ArrowRight"]) {
      assert.equal(h.key(key, { [modifier]: true }).defaultPrevented, false);
      assert.equal(src(h), IMAGES[1].src);
    }
  });
}

test("拡大・原寸大でSpaceを押すと表示中の画像だけを選択・解除し、位置を維持する", async t => {
  const h = await createViewerHarness(t);
  h.open();
  const checkbox = h.el("modal-select");
  assert.equal(h.key(" ").defaultPrevented, true);
  assert.equal(h.key(" ", { repeat: true }).defaultPrevented, true);
  assert.ok(checkbox.checked);
  assert.equal(h.el("selection-count").textContent, "1 selected");

  h.key("ArrowRight");
  h.loadModal();
  assert.equal(checkbox.checked, false);
  h.imageClick();
  h.drag(-70, -30);
  const position = [h.img.style.left, h.img.style.top];
  h.el("zoom-btn").focus();
  h.key(" ");
  assert.ok(checkbox.checked);
  assert.ok(original(h));
  assert.deepEqual([h.img.style.left, h.img.style.top], position);
  assert.equal(h.el("selection-count").textContent, "2 selected");

  h.key("ArrowLeft");
  h.loadModal();
  checkbox.focus();
  h.key(" ");
  assert.equal(checkbox.checked, false);
  h.key("Escape");
  assertClosed(h);
  assert.deepEqual(h.cards.map(card => card.querySelector("input").checked), [false, true, false]);
  assert.equal(h.el("selection-count").textContent, "1 selected");
});

test("拡大・原寸大のShift+Spaceは選択を変えず、フォーカス先の標準操作も防ぐ", async t => {
  const h = await createViewerHarness(t);
  h.open(1);
  for (const isOriginal of [false, true]) {
    if (isOriginal) {
      h.imageClick();
      h.key(" ");
    }
    const selected = h.el("modal-select").checked;
    for (const id of ["close-btn", "modal-select", "modal-download", "zoom-btn", "prev-btn", "next-btn"]) {
      h.el(id).focus();
      assert.equal(h.key(" ", { shiftKey: true }).defaultPrevented, true, id);
      assert.equal(h.el("modal-select").checked, selected);
      assert.equal(original(h), isOriginal);
      assert.equal(src(h), IMAGES[1].src);
    }
  }
});

test("読み込み待ち・失敗時や修飾キー付きのSpaceで画像を選択しない", async t => {
  const h = await createViewerHarness(t);
  h.open(0, { load: false });
  assert.equal(h.key(" ").defaultPrevented, true);
  assert.equal(h.el("modal-select").checked, false);
  h.failModal();
  h.key(" ");
  assert.equal(h.el("modal-select").checked, false);
  h.key("ArrowRight");
  h.loadModal();
  for (const option of ["altKey", "ctrlKey", "metaKey", "isComposing"]) {
    assert.equal(h.key(" ", { [option]: true }).defaultPrevented, false);
    assert.equal(h.key(" ", { [option]: true, shiftKey: true }).defaultPrevented, false);
    assert.equal(h.el("modal-select").checked, false);
  }
  assert.equal(h.el("selection-count").textContent, "0 selected");
});

test("Shift 付き矢印キーは移動し、無関係なキーは奪わない", async t => {
  const h = await createViewerHarness(t);
  h.open();
  assert.equal(h.key("ArrowRight", { shiftKey: true }).defaultPrevented, true);
  assert.equal(src(h), IMAGES[1].src);
  assert.equal(h.key("ArrowLeft", { shiftKey: true }).defaultPrevented, true);
  assert.equal(src(h), IMAGES[0].src);
  assert.equal(h.key("a").defaultPrevented, false);
});

for (const tag of ["input", "textarea", "select", "contenteditable"]) {
  test(tag + " への矢印・Space入力を妨げない", async t => {
    const h = await createViewerHarness(t);
    h.open(1);
    // 背景の inert に依存せず、入力要素をモーダル内に置いてガード自体を確認する。
    const target = h.document.createElement(tag === "contenteditable" ? "div" : tag);
    if (tag === "contenteditable") {
      target.setAttribute("contenteditable", "true");
      // jsdom は isContentEditable を実装しないため、このブラウザー判定値だけ補う。
      Object.defineProperty(target, "isContentEditable", { value: true });
    }
    h.el("modal").appendChild(target);
    for (const key of ["ArrowLeft", "ArrowRight", " "]) {
      assert.equal(h.key(key, {}, target).defaultPrevented, false);
      assert.equal(src(h), IMAGES[1].src);
    }
    assert.equal(h.key(" ", { shiftKey: true }, target).defaultPrevented, false);
    assert.equal(h.key("Escape", {}, target).defaultPrevented, true);
    assertClosed(h);
  });
}

for (const mode of ["zoom", "original", "loading"]) {
  for (const control of ["Escape", "close-btn", "overlay"]) {
    test(mode + " から " + control + " で閉じ、再度開ける", async t => {
      const h = await createViewerHarness(t);
      h.open(0, { load: mode !== "loading" });
      if (mode === "original") h.imageClick();
      if (control === "Escape") assert.equal(h.key("Escape").defaultPrevented, true);
      else h.el(control).click();
      assertClosed(h);
      h.img.dispatchEvent(new h.window.Event("load"));
      assertClosed(h);
      h.open(1);
      assert.equal(src(h), IMAGES[1].src);
      assert.equal(original(h), false);
      assert.equal(h.img.style.left, "0px");
      assert.equal(h.document.activeElement, h.el("close-btn"));
    });
  }
}

test("一覧表示中の矢印・Space・Escape はブラウザー操作を妨げない", async t => {
  const h = await createViewerHarness(t);
  assert.equal(h.key(" ", { shiftKey: true }).defaultPrevented, false);
  for (const key of ["ArrowLeft", "ArrowRight", " ", "Escape"]) {
    assert.equal(h.key(key).defaultPrevented, false);
    assert.ok(hidden(h.el("modal")));
    assert.equal(src(h), null);
  }
});

test("リサイズで拡大時の原寸可否を更新し、原寸時は中央に戻してパンを解除する", async t => {
  const h = await createViewerHarness(t);
  h.open(2);
  h.window.innerWidth = 500;
  h.window.dispatchEvent(new h.window.Event("resize"));
  assert.equal(hidden(h.el("zoom-btn")), false);
  h.imageClick();
  h.mouse(h.img, "mousedown");
  h.mouse(h.document, "mousemove", { clientX: 110 });
  assert.ok(h.img.classList.contains("dragging"));
  h.window.innerWidth = 550;
  h.window.dispatchEvent(new h.window.Event("resize"));
  assert.equal(h.img.style.left, "-25px");
  assert.equal(h.img.style.top, "150px");
  assert.equal(h.img.classList.contains("dragging"), false);
  h.mouse(h.document, "mousemove", { clientX: 400 });
  assert.equal(h.img.style.left, "-25px");
});
