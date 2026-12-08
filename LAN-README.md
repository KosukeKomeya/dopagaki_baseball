# ドパガキ野球 LAN対戦

GitHubから取得した場合は、`package.json` があるフォルダで実行します。配布ZIPを使う場合は、通信テストが動いた `dopagaki_baseball` フォルダに展開します。

1. PC1で古い通信テストを起動中なら、そのPowerShellで Ctrl+C を押します。
2. PC1で対象フォルダを開き、`node server.js` を実行します。既存の `node_modules` をそのまま使えます。依存関係が未導入なら、既存の `package.json` があるフォルダで `npm install` を実行してください。
3. 同じWi-FiのPC1とPC2で、起動時に表示されるPC1のWi-Fi側URLを開きます。
4. 先に開いた人がPC1（初回は投手）、次の人がPC2（初回は打者）です。

投手はキー1〜6で球種を選び、マウスか矢印キーでコースを指定します。Spaceまたは投球ボタンを長押しし、制球ゲージが黄色の範囲に来たら離します。6番は超スローボールです。打者は1（ミート）か2（強振）を選び、照準を合わせてクリックまたはSpaceで振ります。ボールを囲むリングが縮み切る瞬間が打撃の目安です。各画面で最初にクリックかキー操作をすると音が有効になります。

3アウトで攻守交代します。3回表終了時に後攻がリードしていれば終了し、3回裏に後攻が勝ち越した場合もその時点で終了します。3回裏終了時に同点なら引き分けです。途中で切断すると試合はリセットされ、2人が揃い直すと新試合が始まります。満席の画面では空席ができてからページを再読み込みしてください。

## PowerShellでの起動と接続確認

PC1でプロジェクトフォルダに移動して起動します。

```powershell
node server.js
```

PC1の別のPowerShellでWi-FiのIPv4と待ち受けを確認できます。

```powershell
ipconfig
netstat -ano | findstr :3000
```

`0.0.0.0:3000` が `LISTENING` なら、PC2で次を実行します。`192.168.1.10` はPC1のWi-FiのIPv4に置き換えてください。

```powershell
Test-NetConnection 192.168.1.10 -Port 3000
```

`TcpTestSucceeded : True` なら、両方のPCでブラウザーからPC1のURLを開きます。

`EADDRINUSE` が出たときは、PC1でポート3000を使っているサーバーを確認してください。対戦画面が開く場合は、そのURLで遊べます。Wi-Fiが変わった場合は、`ipconfig` に表示される現在のIPv4を使います。

## 自動テスト

Node.js 22以上で `node --test lan.test.js` を実行します。

Playwrightが入っている環境では `node --test lan-browser.test.js` で2人分のブラウザーを使った確認ができます。手元のEdgeを使う場合は、Windows PowerShellで `$env:LAN_BROWSER_CHANNEL='msedge'` を設定してから実行します。
