# Image Extractor ストア説明文（1.2.0提出用）

2026-12-17に作成し、2026-12-18にDeveloper Dashboardへ登録した。下書きを開き直し、日英の概要と詳細説明（日本語1,586文字、英語3,516文字）が原稿と一致することを確認した。[1.2.0の記録](RELEASE_1.2.0.md)と[掲載素材](STORE_ASSETS.md)を参照。

短い説明は `_locales/ja/messages.json` と `_locales/en/messages.json` の `appDescription` に収録。詳細説明は各言語の本文だけを転記する。[Chromeの掲載ガイド](https://developer.chrome.com/docs/webstore/best-listing)も参照。

## Developer Dashboardの開き方

1. [Chrome Web Store Developer Dashboard](https://chrome.google.com/webstore/devconsole/)を開く。ブックマークしておくと次回から開きやすい。
2. 開発者登録したGoogleアカウントでログインする。
3. アイテム一覧から **Image Extractor** を選ぶ。
4. 「ステータス」で審査・公開状況を確認する。説明文や画像は「ストアの掲載情報」、データ取扱い申告は「プライバシー」から確認する。

投稿者名や連絡先メール、通知を確認する場合は、左上のメニューから「設定」を開く。複数のGoogleアカウントを使用していてアイテムが表示されない場合は、開発者登録したアカウントでログインしているか確認する。

この節は管理用の手順であり、ストアの説明欄に貼り付ける文章には含めない。

## 共通の掲載情報

- 名前：Image Extractor
- サポートURL：https://github.com/n-i-practice/chrome-extension-image-extractor/issues
- プライバシーポリシーURL（日本語）：https://github.com/n-i-practice/chrome-extension-image-extractor/blob/main/docs/PRIVACY.md
- プライバシーポリシーURL（英語）：https://github.com/n-i-practice/chrome-extension-image-extractor/blob/main/docs/PRIVACY.en.md

## 日本語

### 短い説明

Webページの画像を別タブに一覧表示。サイズで絞り込み、拡大・原寸表示で確認できます。1枚ずつ保存したり、選んだ画像をまとめてZIPで保存したりできます。

### 詳細説明

Image Extractorは、開いているWebページの画像を別タブにまとめて表示します。サムネイルを見比べながら、必要な画像を1枚ずつ保存したり、選んだ画像を1つのZIPにまとめたりできます。

画像を探す

1. ページを開き、拡張アイコンを押します。画像要素とCSS背景画像から同じURLの重複を除き、画像のサイズと拡張子を一覧に表示します。
2. 最小幅・高さで絞り込みます。初期値はどちらも400pxです。小さい画像も見るには両方を0にして「適用」を押します。SVGとGIFはURLの拡張子を基準に非表示にできます。
3. 画像をクリックして拡大します。画面より大きい画像はもう一度クリックすると原寸大になり、ドラッグで移動できます。左右キーで前後の画像へ移動し、Spaceで選択・解除、Escで一覧に戻ります。

画像を保存する

・1枚だけ保存するには、一覧カード右下か拡大・原寸大表示の右上にあるダウンロードボタンを押します。
・まとめて保存するには、各画像の左上にチェックを入れ、一覧の「一括ダウンロード（ZIP）」を押します。「全選択」は表示中の読み込み済み画像が対象です。フィルターで非表示になった画像は選択から外れます。
・「連番を付ける」は初期状態でオンです。ZIP内のファイル名に一覧順で0001_、0002_と付けます。オフでも同名のファイルは区別されます。

権限と通信

保存時にChromeの「ダウンロードの管理」権限を求めます。ZIP保存では、選択画像を再取得するため、対象の画像配信先へのアクセスも求めます。許可しなくても抽出と閲覧はできます。ZIPはブラウザー内で作成します。

表示や保存時には配信先や転送先と通信し、Chromeの設定などに応じてCookieが送信される場合があります。配信元の制限により表示・保存できない画像もあります。ZIPには取得できた画像だけを入れ、失敗した枚数を表示します。全件失敗時はZIPを作りません。

継続収集と設定

「継続収集」をオンにすると、スクロールなどで元ページに追加された画像が同じ一覧に加わります。オフにしても取得済み画像は残ります。ページ本体が変わらないURL変更では継続し、再読み込み、別ページへの移動、元ページの終了、1,500件の上限到達などで停止します。

「設定を保存」で、適用済みの絞り込み条件、継続収集、連番の設定を次回以降も使えます。継続収集は初期状態でオフです。オンで保存すると、次にアイコンから開いた一覧でも収集が始まります。画面表示は日本語と英語に対応しています。

対応範囲とプライバシー

Chromeの内部ページなどでは抽出できません。Canvasの描画内容、Shadow DOM内部の画像、通信にだけ現れる画像URLは対象外です。

画像URLと一覧の管理情報はブラウザー内に一時保存し、その一覧の最後のタブを閉じるか別ページに移動すると削除処理を行います。保存した設定とダウンロードしたファイルは残ります。画像、画像URL、利用状況を開発者のサーバーへ送信しません。

プライバシーポリシー
https://github.com/n-i-practice/chrome-extension-image-extractor/blob/main/docs/PRIVACY.md

全機能を無料で利用できます。Ko-fiでの支援は任意です。

お問い合わせ・不具合報告
https://github.com/n-i-practice/chrome-extension-image-extractor/issues

投稿にはGitHubアカウントが必要です。投稿は公開されるため、個人情報、認証情報、非公開ページのURLや画像を含めないでください。

## English

### Short description

Browse images from a web page in a new tab. Filter by size, zoom in, and download one image or save a selection as a ZIP.

### Detailed description

Image Extractor opens the images from your current web page in a new tab. Compare thumbnails, save a single image, or select several images and download them together as one ZIP file.

Find images

1. Open a page and click the extension icon. The viewer lists images from image elements and CSS backgrounds, removes duplicate URLs, and shows dimensions and file extensions.
2. Filter by minimum width and height. Both default to 400 pixels. To see smaller images, set both to 0 and click Apply. You can also hide SVG and GIF images based on the file extension in the URL.
3. Click an image for a closer look. If it is larger than the screen, click again to view it at its original size and drag to pan. Use the left and right arrow keys to browse, Space to select or deselect, and Esc to return to the list.

Save images

• To save one image, click the download button at the bottom right of its card or at the top right of the enlarged or original-size view.
• To save several images, check the box at the top left of each image, then click Download ZIP in the list. Select all includes visible images that have finished loading. Applying a filter deselects images it hides.
• Number files is on by default. It adds prefixes such as 0001_ and 0002_ in list order. When it is off, files with the same name still get distinct names.

Permissions and connections

Chrome asks for permission to manage downloads when you save a file. ZIP downloads also request access to the hosts of the selected images so the extension can fetch them again. You can still browse images if you decline. The ZIP is created in your browser.

Viewing and saving images can send requests to image hosts and redirect destinations. Chrome may include cookies depending on your settings and the site's rules. Some sites restrict viewing or saving. If some images cannot be retrieved, the ZIP includes the others and the viewer shows how many failed. If all fail, no ZIP is created.

Continuous collection and settings

Turn on Continuous collection to add images that appear on the source page as you scroll. Turning it off keeps the images already listed. Collection continues if the URL changes within the same document. It stops when the source page reloads, opens a different document, or closes, or when the list reaches 1,500 images.

Click Save settings to reuse applied filters, Continuous collection, and Number files in future lists. Continuous collection is off by default. If you save it as on, it starts again when you open a new list from the extension icon. The viewer supports English and Japanese.

Scope and privacy

Extraction is unavailable on restricted pages such as Chrome internal pages. The extension skips canvas drawings, images inside Shadow DOM, and image URLs that appear only in network traffic.

Image URLs and list information are stored temporarily in your browser. The extension starts clearing them when you close the last tab for that list or navigate away from it. Saved settings and downloaded files remain. The extension does not send images, image URLs, or usage data to the developer's server.

Privacy policy
https://github.com/n-i-practice/chrome-extension-image-extractor/blob/main/docs/PRIVACY.en.md

All features are free. Support through Ko-fi is optional.

Support and bug reports
https://github.com/n-i-practice/chrome-extension-image-extractor/issues

Posting requires a GitHub account. Issues are public. Please leave out personal information, credentials, private URLs, and private images.
