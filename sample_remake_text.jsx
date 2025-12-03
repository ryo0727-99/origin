(function () {
    app.beginUndoGroup("Auto Slideshow with Text and Fade");

    // ======== 設定 ========
    var imgFolder = "C:/ws/sample_adobe/sample_image/";
    var txtFolder = "C:/ws/sample_adobe/sample_text/";
    var audioFolder = "C:/ws/sample_adobe/sample_audio/";
    var pythonScript = "C:/ws/sample_adobe/gtts_generator.py"; // gTTSスクリプトのパス
    var compName = "AutoShow";
    var compW = 1920;
    var compH = 1080;
    var frameRate = 29.97;
    var defaultPerDuration = 10; // デフォルトの各ペア時間
    var fadeTime = 2; // フェード2秒

    // 各セグメントの実際の長さを格納する配列
    var segmentDurations = [];
    var totalDuration = 0;

    // ======== プロジェクト・コンポ作成（仮の長さで作成、後で調整） ========
    if (app.project === null) app.newProject();
    var comp = app.project.items.addComp(compName, compW, compH, 1, 50, frameRate);

    // ======== ファイル存在確認用関数 ========
    function safeImportImage(filePath) {
        var file = File(filePath);
        if (!file.exists) throw new Error("画像が存在しません: " + filePath);

        var io = new ImportOptions(file);
        var footage = app.project.importFile(io);
        return footage;
    }

    function safeReadText(filePath) {
        var file = File(filePath);
        if (!file.exists) throw new Error("テキストが存在しません: " + filePath);

        if (!file.open("r")) throw new Error("テキストを開けませんでした: " + filePath);
        var content = file.read();
        file.close();
        return content;
    }

    // ======== gTTSを使用した音声合成関数 ========
    function generateSpeechGTTS(textFilePath, outputPath, language) {
        language = language || 'ja'; // デフォルトは日本語
        
        // 出力フォルダが存在しない場合は作成
        var outputFile = File(outputPath);
        var outputDir = outputFile.parent;
        if (!outputDir.exists) {
            outputDir.create();
        }
        
        // 既存の音声ファイルを削除
        if (outputFile.exists) {
            outputFile.remove();
        }
        
        // Pythonスクリプトの存在確認
        var scriptFile = File(pythonScript);
        if (!scriptFile.exists) {
            throw new Error("gTTSスクリプトが見つかりません: " + pythonScript);
        }
        
        try {
            // Pythonスクリプト実行（python環境はある前提）
            var command = 'python "' + pythonScript + '" "' + textFilePath + '" "' + outputPath + '" --language ' + language;
            
            // デバッグ: 実行コマンドを表示
            alert("実行するコマンド:\n" + command);
            
            // デバッグ: ファイル存在確認
            alert("テキストファイル存在確認: " + File(textFilePath).exists + "\nPythonスクリプト存在確認: " + File(pythonScript).exists);
            
            // コマンド実行
            alert("Pythonスクリプトを実行します...");
            var result = system.callSystem(command);
            alert("コマンド実行結果: " + result);
            
            // 音声ファイル生成完了を待機（延長版）
            var maxWaitTime = 90; // 最大90秒待機（3倍に延長）
            var waitCount = 0;
            var checkInterval = 2; // 2秒間隔でチェック
            
            alert("音声ファイル生成を待機中... (最大" + maxWaitTime + "秒)");
            
            while (waitCount < maxWaitTime) {
                $.sleep(checkInterval * 1000);
                waitCount += checkInterval;
                
                // デバッグ: 30秒ごとに状況を報告
                if (waitCount % 30 === 0) {
                    var fileExists = outputFile.exists;
                    var fileSize = fileExists ? outputFile.length : 0;
                    alert("待機中... " + waitCount + "/" + maxWaitTime + "秒\nファイル存在: " + fileExists + "\nファイルサイズ: " + fileSize + " bytes");
                }
                
                // ファイル存在とサイズチェック
                if (outputFile.exists) {
                    alert("音声ファイル検出! サイズ確認中...");
                    // ファイルが存在したらさらに2秒待って書き込み完了を確認
                    $.sleep(2000);
                    
                    if (outputFile.length > 0) {
                        alert("音声ファイル生成完了: " + outputFile.length + " bytes");
                        break;
                    } else {
                        alert("ファイルは存在しますが、サイズが0バイトです。書き込み中...");
                    }
                }
            }
            
            // 音声ファイルが実際に作成されたか確認
            if (!outputFile.exists) {
                throw new Error("音声ファイルが作成されませんでした（タイムアウト: " + maxWaitTime + "秒）");
            }
            
            // ファイルサイズをチェック（0バイトの場合はエラー）
            if (outputFile.length === 0) {
                outputFile.remove();
                throw new Error("音声ファイルが空です");
            }
            
            return true;
        } catch (e) {
            throw new Error("gTTS音声生成エラー: " + e.message);
        }
    }

    // ======== 各ペアを配置 ========
    var currentTime = 0; // 現在の開始時間を追跡

    for (var i = 1; i <= 5; i++) {
        var indexStr = (i <= 5) ? ("0" + i) : String(i);
        var imgPath = imgFolder + indexStr + ".JPG";
        var txtPath = txtFolder + indexStr + ".txt";
        var audioPath = audioFolder + indexStr + ".mp3"; // gTTSはMP3で出力

        try {
            // === テキスト読み込み ===
            var textContent = safeReadText(txtPath);
            
            // デバッグ情報表示
            alert("処理中のテキスト (" + indexStr + "):\n" + textContent.substring(0, 100) + (textContent.length > 100 ? "..." : ""));

            // === 音声生成 ===
            var actualDuration = defaultPerDuration; // デフォルト値
            var audioFootage = null;

            try {
                alert("gTTSで音声を生成中... (" + indexStr + ")\n※インターネット接続が必要です\n※生成には時間がかかる場合があります");
                
                // gTTSで音声生成
                generateSpeechGTTS(txtPath, audioPath, 'ja');
                
                // 音声ファイルをインポートして長さを取得
                var audioFile = File(audioPath);
                if (audioFile.exists && audioFile.length > 0) {
                    // インポート前に少し待機
                    $.sleep(1000);
                    
                    var audioIO = new ImportOptions(audioFile);
                    audioFootage = app.project.importFile(audioIO);
                    
                    // 音声の長さとデフォルト時間の長い方を採用
                    var audioDuration = audioFootage.duration;
                    actualDuration = Math.max(audioDuration, defaultPerDuration);
                    
                    alert("✅ 音声生成完了 [gTTS]\n長さ: " + audioDuration.toFixed(2) + "秒 → セグメント長さ: " + actualDuration.toFixed(2) + "秒");
                } else {
                    alert("⚠️ 音声ファイルが見つからないか空です。デフォルト時間を使用: " + audioPath);
                }
            } catch (audioErr) {
                alert("⚠️ gTTS音声生成に失敗 (" + indexStr + "): " + audioErr.message + "\nデフォルト時間を使用\n※Python環境やインターネット接続を確認してください");
            }

            // セグメント長さを記録
            segmentDurations.push(actualDuration);
            
            // === 画像 ===
            var footage = safeImportImage(imgPath);
            var imgLayer = comp.layers.add(footage);
            imgLayer.startTime = currentTime;
            imgLayer.outPoint = currentTime + actualDuration;
            imgLayer.transform.position.setValue([compW / 2, compH / 2]);

            // フェードイン・アウト（セグメント長さに応じて調整）
            var fadeInEnd = imgLayer.startTime + fadeTime;
            var fadeOutStart = imgLayer.outPoint - fadeTime;
            
            // フェード時間がセグメント長さの半分を超えないように調整
            var maxFadeTime = actualDuration / 2;
            if (fadeTime > maxFadeTime) {
                fadeInEnd = imgLayer.startTime + maxFadeTime;
                fadeOutStart = imgLayer.outPoint - maxFadeTime;
            }
            
            var opacity = imgLayer.property("ADBE Transform Group").property("ADBE Opacity");
            opacity.setValueAtTime(imgLayer.startTime, 0);
            opacity.setValueAtTime(fadeInEnd, 100);
            opacity.setValueAtTime(fadeOutStart, 100);
            opacity.setValueAtTime(imgLayer.outPoint, 0);

            // === テキスト ===
            var textLayer = comp.layers.addText(textContent);
            textLayer.startTime = currentTime;
            textLayer.outPoint = currentTime + actualDuration;

            // 中央・白・大きめ設定
            var textProp = textLayer.property("Source Text").value;
            textProp.fontSize = 120;
            textProp.fillColor = [1, 1, 1];
            textProp.justification = ParagraphJustification.CENTER_JUSTIFY;
            textLayer.property("Source Text").setValue(textProp);
            textLayer.property("ADBE Transform Group").property("ADBE Position").setValue([compW / 2, compH / 2]);

            // テキストのフェードも同様に
            var tOpacity = textLayer.property("ADBE Transform Group").property("ADBE Opacity");
            tOpacity.setValueAtTime(textLayer.startTime, 0);
            tOpacity.setValueAtTime(fadeInEnd, 100);
            tOpacity.setValueAtTime(fadeOutStart, 100);
            tOpacity.setValueAtTime(textLayer.outPoint, 0);

            // === 音声追加 ===
            if (audioFootage) {
                var audioLayer = comp.layers.add(audioFootage);
                audioLayer.startTime = currentTime;
                audioLayer.outPoint = currentTime + audioFootage.duration; // 音声本来の長さで再生
                
                alert("✅ 音声追加完了: " + indexStr + ".mp3 (長さ: " + audioFootage.duration.toFixed(2) + "秒)");
            }

            // 次のセグメントの開始時間を更新
            currentTime += actualDuration;
            totalDuration += actualDuration;

        } catch (err) {
            alert("❌ エラー (" + indexStr + "): " + err.message);
            // エラーが発生した場合でもデフォルト時間で進行
            segmentDurations.push(defaultPerDuration);
            currentTime += defaultPerDuration;
            totalDuration += defaultPerDuration;
        }
    }

    // ======== コンポジションの長さを最終調整 ========
    comp.duration = totalDuration;

    app.endUndoGroup();
    alert("✅ すべての画像とテキストの配置が完了しました！\n総時間: " + totalDuration.toFixed(2) + "秒\nセグメント時間: " + segmentDurations.join(", ") + "秒");
})();
