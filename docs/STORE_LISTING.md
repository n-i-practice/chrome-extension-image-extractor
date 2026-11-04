# Image Extractor ストア説明文（1.1.0審査申請済み）

1.1.0向けの日英の掲載文。設定保存と継続収集を含む。2026-11-05にDashboardへ反映して下書き保存し、保存後の本文と原本の一致を確認した。同日にChrome用言語辞書の短い概要文も以下の文面へ揃え、ZIPを再作成・再アップロードして表示を確認した。その後、ユーザーが同日に1.1.0の審査申請を完了したと報告している。審査結果・公開待ち。素材構成は [STORE_ASSETS.md](STORE_ASSETS.md) を参照。2026-10-24に日英の掲載情報を登録・最終確認し、同日にユーザーがバージョン1.0の審査申請を完了。2026-10-26に[ストア公開](https://chromewebstore.google.com/detail/image-extractor/imepdpgnjecdhoininglkmpdmkghindk)と公開版の動作確認を完了（ユーザー報告）。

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

Webページの画像を別タブに一覧表示。サイズで絞り込み、SVG・GIFを非表示にして、拡大・原寸表示で確認できます。

### 詳細説明

Image Extractorは、開いているWebページの画像を別タブにまとめて表示するChrome拡張です。サムネイルで全体を見渡し、気になる画像を拡大して確認できます。

主な機能

・ページ内の画像要素とCSS背景画像から画像URLを抽出
・同一URLの重複を除いてサムネイルを一覧表示
・画像の幅・高さと、URLから判定した拡張子を表示
・最小幅・最小高さ、SVG・GIFの非表示で絞り込み
・適用済みのフィルターと継続収集ON/OFFの設定保存
・一覧画面のスイッチで、元ページのDOM変更による追加画像を継続収集
・画面に合わせた拡大表示と、大きな画像の原寸表示
・原寸表示中のドラッグ移動、左右キーでの画像切り替え
・日本語・英語の表示切り替え

使い方

1. 画像を確認したいWebページを開きます。
2. 拡張アイコンを押すと、新しいタブに画像一覧が開きます。
3. 必要に応じて絞り込み、画像をクリックして拡大表示します。

未保存時の最小サイズは幅・高さともに400pxです。小さい画像も表示する場合は、両方を0にして「適用」を押してください。大きな画像は拡大表示中に画像をクリックすると原寸表示に切り替えられます。左右キーで前後へ移動し、Escapeで一覧に戻れます。

対応範囲

最初にアイコンを押した時点のページ内の画像を抽出します。「継続収集」をONにすると、元ページをスクロールするなどしてDOMに追加された画像も同じ一覧へ収集します。OFFで収集を止めても、取得済み画像は残ります。ページ本体が同じSPA内のURL変更では継続します。再読み込み・別ページへの移動・元ページの終了や1500件の上限到達で停止します。

「設定を保存」は、適用済みの最小サイズ・SVG/GIF非表示・継続収集ON/OFFを次回以降に使う操作です。入力途中の未適用サイズは保存しません。未保存時の継続収集はOFFで、ONを保存すると次にアイコンから開いた一覧で自動開始します。保存値はブラウザー内で保持され、再起動後も残ります。

配信元の制限などにより表示できない画像があります。Chromeの内部ページなどでは抽出できません。SVG・GIFの絞り込みはURLの拡張子を基準にします。画像の一括ダウンロード機能はありません。

canvasに描画された内容、Shadow DOM内部の画像、通信上だけに現れて画像要素やCSS背景画像から参照できない画像URLは、抽出対象外です。

データと利用料金

画像URLと一覧管理用の情報はブラウザー内のセッション用ストレージに一時保存し、最後のViewerタブを閉じるか別ページへ移動し、その一覧を表示するタブがなくなった際に削除処理を行います。削除の失敗や処理の中断などで残った一時データも、ブラウザーを終了して再起動すると消去されます。画像表示時は画像の配信元へ通信します。開発者のサーバーへ画像URLや利用状況を送信する機能はありません。

プライバシーポリシー：https://github.com/n-i-practice/chrome-extension-image-extractor/blob/main/docs/PRIVACY.md

機能は無料で利用できます。任意のKo-fi支援ボタンがありますが、支援の有無による機能制限はありません。

お問い合わせ・不具合報告

https://github.com/n-i-practice/chrome-extension-image-extractor/issues

投稿にはGitHubアカウントが必要です。投稿内容は公開されるため、個人情報・認証情報・非公開ページのURLや画像を含めないでください。

## English

### Short description

View page images in a new tab. Filter by size, hide SVG and GIF images, and inspect images in a larger view or at original size.

### Detailed description

Image Extractor is a Chrome extension that brings images from the page you are viewing into a separate viewer tab. Browse thumbnails, filter the list, and open an image for a closer look.

Features

• Extract image URLs from image elements and CSS background images
• Browse thumbnails with duplicate URLs removed
• See image dimensions and file extensions identified from URLs
• Filter by minimum width and height, or hide SVG and GIF images
• Save applied filters and the Continuous collection on/off preference
• Use the viewer switch to collect additional images exposed by DOM changes in the source page
• Fit images to the screen or view large images at their original size
• Drag to pan in original-size view and use the arrow keys to move between images
• Switch between English and Japanese

How to use

1. Open the web page whose images you want to inspect.
2. Click the extension icon to open the image list in a new tab.
3. Adjust the filters as needed, then click an image to open the larger view.

Without saved settings, the minimum width and height are both 400 pixels. To include smaller images, set both values to 0 and click Apply. For large images, click the image in the larger view to switch to its original size. Use the left and right arrow keys to move between images, and press Escape to return to the list.

Scope and limitations

The initial extraction uses images present when you click the icon. Turn on Continuous collection to add images exposed in the source page DOM later, such as while scrolling, to the same list. Turning it off keeps images already collected. Collection continues through SPA URL changes that keep the same underlying document. It stops when the source page reloads, navigates to a different document, or closes, or when the list reaches its 1,500-image limit.

Save settings preserves applied minimum sizes, Hide SVG/GIF, and Continuous collection on/off for future lists. Unapplied size edits are not saved. Continuous collection is off without saved settings; saving it as on automatically starts collection in new lists opened through the icon. Preferences stay in the browser, including after restarts.

Some images may not display because of restrictions imposed by their host. Extraction is unavailable on Chrome internal pages and other restricted pages. SVG and GIF filters use the file extension in the URL. Bulk image downloading is not included.

Canvas drawings, images inside Shadow DOM, and image URLs that appear only in network traffic without being exposed through image elements or CSS background images are outside the scope of extraction.

Data and pricing

Image URLs and list management data are stored temporarily in the browser's session storage for the extension. The extension performs deletion when the last viewer tab for that list closes or navigates away. If temporary data remains because deletion fails, processing is interrupted, or a similar issue occurs, it is cleared when the browser exits and restarts. Displaying images sends requests to their image hosts. The extension has no feature that sends image URLs or usage analytics to the developer's server.

Privacy policy: https://github.com/n-i-practice/chrome-extension-image-extractor/blob/main/docs/PRIVACY.en.md

All features are free to use. An optional Ko-fi support button is available, with no feature restrictions based on whether you contribute.

Support and bug reports

https://github.com/n-i-practice/chrome-extension-image-extractor/issues

A GitHub account is required to post. Issues are public, so please do not include personal information, credentials, or private page URLs or images.
