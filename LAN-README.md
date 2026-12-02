# ドパガキ野球 LAN対戦

GitHubから取得した場合は、`package.json` があるフォルダで実行します。配布ZIPを使う場合は、通信テストが動いた `dopagaki_baseball` フォルダに展開します。

1. PC1で古い通信テストを起動中なら、そのPowerShellで Ctrl+C を押します。
2. PC1で対象フォルダを開き、`node server.js` を実行します。既存の `node_modules` をそのまま使えます。依存関係が未導入なら、既存の `package.json` があるフォルダで `npm install` を実行してください。
3. 同じWi-FiのPC1とPC2で、起動時に表示されるPC1のWi-Fi側URLを開きます。
4. 先に開いた人がPC1（初回は投手）、次の人がPC2（初回は打者）です。

投手はキー1〜5で球種を選び、マウスでコースを指定します。Spaceまたは投球ボタンを長押しし、制球ゲージが黄色の範囲に来たら離します。打者は1（ミート）か2（強振）を選び、マウスで狙ってクリックまたはSpaceで振ります。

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

## 自動テスト

Node.js 22以上で `node --test lan.test.js` を実行します。
