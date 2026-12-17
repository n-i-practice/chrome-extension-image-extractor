# 1.2.0 リリース記録

2026-12-18にChrome Web Storeへ1.2.0を審査申請した。申請直後の状態は「審査待ち」。審査に合格すると自動公開される設定で、公開後の確認は未実施。[前版の記録](RELEASE_1.1.0.md)と[公開チェックリスト](TODO.md)を参照。

## Chrome Web Storeへの登録（2026-12-18）

- [Image Extractor](https://chromewebstore.google.com/detail/image-extractor/imepdpgnjecdhoininglkmpdmkghindk) の既存アイテムに下記ZIPを登録した。パッケージ画面で公開版1.1.0と下書き1.2.0を確認した。
- 下書きを開き直し、[日英の概要と詳細説明](STORE_LISTING.md)、[日本語・英語・全言語向けの各3枚](STORE_ASSETS.md)と掲載順、サポート先を確認した。
- [プライバシー申告](STORE_PRIVACY.md)の単一用途、権限理由、選択済みのデータ種類と確認項目、日本語ポリシーのURLを照合した。任意ホスト権限の説明は `downloads` 欄に併記した。
- 「審査の合格後に『Image Extractor』を自動的に公開する」を選択した状態で送信した。送信完了メッセージと[Developer Dashboard](https://chrome.google.com/webstore/devconsole/)の「このドラフトは審査待ちです。」を確認した。

## 変更内容

- 一覧、拡大、原寸大からの個別保存。3画面で選択状態を共有し、一覧では全選択・選択解除、拡大・原寸大ではSpaceで選択を切り替えられる。
- 選択した画像を一覧順で1つのZIPに保存。連番のオン・オフを設定に保存できる。同名処理、部分失敗の案内、継続収集切り替え時の設定保存も確認した。
- 個別・ZIP保存時は任意の `downloads`、ZIP保存時は選択画像のHTTP・HTTPS配信先に対する任意のホスト権限を要求する。抽出・閲覧時の必須権限に変更はない。

## 配布候補

| 項目 | 内容 |
| --- | --- |
| 基点コミット | `9561a101aa3e88f2f77f0a75443962457f266a78` |
| ファイル | `.vite/releases/image-extractor-v1.2.0.zip` |
| サイズ | 50,364バイト、15ファイル |
| SHA-256 | `ed50ce9ab4e7a46567baa0d603570c07d93e6570c486fecd3785cc720fd5b80f` |
| ファイル別のハッシュ | `.vite/releases/image-extractor-v1.2.0.json` |
| 提出用フォルダー | `.vite/releases/store-upload-1.2.0/` |

ZIPと提出用フォルダーはGit管理外。提出用フォルダーに同一のZIP、日英の `description.txt` と一覧画像、共通の拡大・原寸大画像を用意した。短い概要はZIP内の言語辞書と[掲載原稿](STORE_LISTING.md)で一致する。[掲載画像の順序](STORE_ASSETS.md)と[申告内容](STORE_PRIVACY.md)も参照。

## 配布物の検証

- 自動テスト166件、型チェック、クリーンビルドに成功。追跡対象に差分がない状態で、ビルドに必要なファイルを別フォルダーにコピーし、空の出力先に生成した。以前のビルドのJS・CSSは含めていない。
- ZIP直下の `manifest.json`、バージョン、必須・任意権限、background・content・Viewerと参照先、日英辞書、アイコン5種、Ko-fi画像、client-zipライセンスを検査。CRCに異常はなく、展開した全ファイルがビルドと一致した。
- 展開した拡張を独立したヘッドレスChrome for Testing 156.0.8078.80で起動。ローカルの画像3枚を抽出し、個別保存とその後のZIP保存で権限を拒否してから再試行し、許可後の保存を確認した。個別画像とZIP内の選択画像2枚は元のデータと一致した。[検証記録](TESTING.md#120配布zipの展開確認2026-12-17)を参照。
- GitHubの `main` に公開対象を反映。[日本語](https://github.com/n-i-practice/chrome-extension-image-extractor/blob/main/docs/PRIVACY.md)・[英語](https://github.com/n-i-practice/chrome-extension-image-extractor/blob/main/docs/PRIVACY.en.md)のページが認証なしでHTTP 200を返し、更新日と保存機能の説明が表示された。公開中のMarkdownは両言語とも改行を正規化して原本と一致した。

## HTTP配信と転送の方針

2026-12-18に、1.2.0では一覧・拡大・原寸大表示、個別保存、ZIP保存のすべてでHTTP画像を引き続き許可する方針を決定した。拡張側でHTTPをHTTPSに書き換えず、HTTPからHTTPS、HTTPSからHTTPのどちらの転送にも独自の遮断処理を追加しない。Chromeや配信先の制限は引き続き適用されるため、一覧で表示できても保存できない場合がある。

この決定による製品コード・権限・言語辞書の変更はなく、上記の配布候補を使用する。[一覧表示と保存の検証結果](TESTING.md#一覧表示と転送の確認)も参照。

HTTP通信は暗号化されない。テストでは画像URLの模擬クエリと送信条件に合う模擬CookieがHTTP配信先に届いた。転送先にも転送先URLの模擬クエリが届いた。開発者のサーバーへの送信は実装していない。

[Chrome Web Storeの取扱い要件](https://developer.chrome.com/docs/webstore/program-policies/policies#protecting-user-privacy)は利用者データの安全な送信を求めている。[FAQの設問15](https://developer.chrome.com/docs/webstore/program-policies/user-data-faq)には利用者が接続先を指定するクライアントの例があるが、ページで指定された画像配信先や転送先すべてへの適用は確認できていない。ポリシーへの記載だけで安全性を保証することはできない。

今後、実装や言語辞書を変更した場合は、配布ZIPを作り直し、検証結果とハッシュも更新する。
