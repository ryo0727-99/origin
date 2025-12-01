# Adobe After Effects 音声付きスライドショー - セットアップガイド

## 概要

このプロジェクトは、Adobe After EffectsのExtendScriptを使用して、画像とテキストから音声付きスライドショーを自動生成するシステムです。音声生成にはgTTS（Google Text-to-Speech）を使用し、フォールバックとしてWindows SAPIを使用します。

## ファイル構成

```
C:/ws/sample_adobe/
├── sample_remake_text.jsx     # After Effects用メインスクリプト
├── gtts_generator.py          # 音声生成用Pythonスクリプト
├── setup_guide.md             # このファイル（セットアップガイド）
├── sample_image/              # 画像ファイルフォルダ
│   ├── 01.JPG
│   ├── 02.JPG
│   ├── 03.JPG
│   ├── 04.JPG
│   └── 05.JPG
├── sample_text/               # テキストファイルフォルダ
│   ├── 01.txt
│   ├── 02.txt
│   ├── 03.txt
│   ├── 04.txt
│   └── 05.txt
└── sample_audio/              # 音声ファイル出力フォルダ（自動作成）
    ├── 01.mp3 (gTTS使用時)
    ├── 01.wav (フォールバック時)
    └── ...
```

## セットアップ手順

### 1. Python環境のセットアップ

#### 1.1 Pythonのインストール確認
```bash
# コマンドプロンプトまたはPowerShellで実行
python --version
```

Pythonがインストールされていない場合：
- [Python公式サイト](https://www.python.org/downloads/)からPython 3.x以降をダウンロードしてインストール
- インストール時に「Add Python to PATH」にチェックを入れる

#### 1.2 gTTSライブラリのインストール
```bash
# gTTSをインストール
pip install gtts

# インストール確認
python -c "import gtts; print('gTTS インストール完了')"
```

### 2. 環境テスト

#### 2.1 After Effectsでのテスト
1. Adobe After Effectsを起動
2. `sample_remake_text.jsx`をExtendScript Debuggerで開く
3. スクリプトを実行

## 動作仕様

### 音声生成の優先順位
1. **第1優先**: gTTS（Google Text-to-Speech）
   - 高品質な音声（MP3形式）
   - インターネット接続が必要
   - プラットフォーム非依存

2. **フォールバック**: Windows SAPI
   - Windows標準の音声エンジン（WAV形式）
   - オフラインで動作
   - Windows専用

### 動的時間調整
- 各セグメントの表示時間は音声の長さに合わせて自動調整
- デフォルトは10秒、音声がそれより長い場合は延長
- フェードイン・アウト効果も動的に調整

## トラブルシューティング

### Python関連のエラー

#### エラー: "Pythonが見つかりません"
**解決方法:**
1. Pythonのインストール確認
2. PATHの設定確認
3. コマンドプロンプトで `python --version` または `python3 --version` を実行

#### エラー: "gTTSライブラリがインストールされていません"
**解決方法:**
```bash
pip install gtts
```

#### エラー: "インターネット接続エラー"
**解決方法:**
1. インターネット接続を確認
2. ファイアウォールの設定確認
3. プロキシ環境の場合は設定確認

### After Effects関連のエラー

#### エラー: "gTTSスクリプトが見つかりません"
**解決方法:**
1. `gtts_generator.py` が正しい場所にあることを確認
2. `sample_remake_text.jsx` の `pythonScript` パスが正しいことを確認

#### エラー: "音声ファイルが作成されませんでした"
**解決方法:**
1. フォールバック機能が自動的に作動
2. Windows SAPIを使用してWAV形式で音声生成
3. それも失敗する場合はデフォルト時間（10秒）で動画作成

## 使用方法

### 基本的な使用手順
1. `sample_image/` フォルダに画像ファイル（01.JPG〜05.JPG）を配置
2. `sample_text/` フォルダにテキストファイル（01.txt〜05.txt）を配置
3. Adobe After Effectsで `sample_remake_text.jsx` を実行
4. 音声付きスライドショーが自動生成される

### カスタマイズ
- 画像数を変更する場合：スクリプト内の `for (var i = 1; i <= 5; i++)` の数字を変更
- 言語を変更する場合：`generateSpeechGTTS(txtPath, audioPath, 'en')` のように言語コードを変更
- フェード時間を変更する場合：`fadeTime` 変数を調整

## 依存関係

### 必須
- Adobe After Effects（ExtendScript対応版）
- Windows OS（フォールバック機能のため）

### オプション（推奨）
- Python 3.8以降
- gTTSライブラリ
- インターネット接続

## サポートする音声言語

gTTSは50以上の言語をサポート：
- 日本語: `ja`
- 英語: `en`
- 中国語（簡体字）: `zh-cn`
- 韓国語: `ko`
- フランス語: `fr`
- ドイツ語: `de`
- スペイン語: `es`
- その他多数

## ライセンスと注意事項

- gTTSはGoogleのサービスを使用するため、Googleの利用規約に従ってください
- 商用利用の場合は適切なライセンス確認を行ってください
- 大量の音声生成を行う場合はAPI制限に注意してください

---