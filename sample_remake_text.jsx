(function () {
    app.beginUndoGroup("Auto Slideshow with Text and Fade");

    // ======== 設定 ========
    var imgFolder = "C:/ws/sample_adobe/sample_image/";
    var txtFolder = "C:/ws/sample_adobe/sample_text/";
    var audioFolder = "C:/ws/sample_adobe/sample_audio/";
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

    // ======== テキスト前処理関数 ========
    function preprocessText(text) {
        // 改行を削除
        text = text.replace(/\r\n/g, " ").replace(/\n/g, " ").replace(/\r/g, " ");
        
        // 連続するスペースを単一スペースに変換
        text = text.replace(/\s+/g, " ");
        
        // 先頭と末尾の空白を削除
        text = text.replace(/^\s+|\s+$/g, "");
        
        // VBScriptで問題となる可能性のある文字をエスケープ
        text = text.replace(/"/g, '""');
        text = text.replace(/\\/g, "\\\\");
        
        // 長すぎるテキストは分割（SAPI制限回避）
        if (text.length > 1000) {
            text = text.substring(0, 1000) + "...";
        }
        
        return text;
    }

    // ======== 音声合成関数（改良版） ========
    function generateSpeech(text, outputPath, voiceSpeed) {
        voiceSpeed = voiceSpeed || 0; // -10 (遅い) ～ 10 (速い)
        
        // テキストを前処理
        var processedText = preprocessText(text);
        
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
        
        // Windows形式のパスに変換
        var windowsPath = outputPath.replace(/\//g, "\\");
        
        // VBScriptをより安全に構築
        var vbsScript = [
            'On Error Resume Next',
            'Set sapi = CreateObject("SAPI.SpVoice")',
            'If Err.Number <> 0 Then',
            '    WScript.Echo "SAPI初期化エラー: " & Err.Description',
            '    WScript.Quit 1',
            'End If',
            '',
            'Set file = CreateObject("SAPI.SpFileStream")',
            'If Err.Number <> 0 Then',
            '    WScript.Echo "ファイルストリーム作成エラー: " & Err.Description',
            '    WScript.Quit 1',
            'End If',
            '',
            'file.Open "' + windowsPath + '", 3',
            'If Err.Number <> 0 Then',
            '    WScript.Echo "ファイルオープンエラー: " & Err.Description',
            '    WScript.Quit 1',
            'End If',
            '',
            'Set sapi.AudioOutputStream = file',
            'sapi.Rate = ' + voiceSpeed,
            '',
            '\'日本語音声エンジンを設定',
            'For Each voice In sapi.GetVoices()',
            '    If InStr(voice.GetDescription(), "Japanese") > 0 Or InStr(voice.GetDescription(), "日本語") > 0 Then',
            '        Set sapi.Voice = voice',
            '        Exit For',
            '    End If',
            'Next',
            '',
            'sapi.Speak "' + processedText + '"',
            'If Err.Number <> 0 Then',
            '    WScript.Echo "音声生成エラー: " & Err.Description',
            '    file.Close',
            '    WScript.Quit 1',
            'End If',
            '',
            'file.Close',
            'WScript.Echo "音声生成完了"'
        ].join('\n');
        
        var tempVbs = File(Folder.temp.fsName + "/tts_temp.vbs");
        tempVbs.open("w");
        tempVbs.write(vbsScript);
        tempVbs.close();
        
        try {
            // コマンド実行
            var result = system.callSystem('cscript //nologo "' + tempVbs.fsName + '"');
            
            // しばらく待機（音声ファイル生成完了を待つ）
            $.sleep(1000);
            
            tempVbs.remove();
            
            // 音声ファイルが実際に作成されたか確認
            if (!outputFile.exists) {
                throw new Error("音声ファイルが作成されませんでした");
            }
            
            // ファイルサイズをチェック（0バイトの場合はエラー）
            if (outputFile.length === 0) {
                outputFile.remove();
                throw new Error("音声ファイルが空です");
            }
            
            return true;
        } catch (e) {
            if (tempVbs.exists) tempVbs.remove();
            throw new Error("音声生成エラー: " + e.message);
        }
    }

    // ======== 各ペアを配置 ========
    var currentTime = 0; // 現在の開始時間を追跡

    for (var i = 1; i <= 5; i++) {
        var indexStr = (i <= 5) ? ("0" + i) : String(i);
        var imgPath = imgFolder + indexStr + ".JPG";
        var txtPath = txtFolder + indexStr + ".txt";
        var audioPath = audioFolder + indexStr + ".wav";

        try {
            // === テキスト読み込み ===
            var textContent = safeReadText(txtPath);
            
            // デバッグ情報表示
            alert("処理中のテキスト (" + indexStr + "):\n" + textContent.substring(0, 100) + (textContent.length > 100 ? "..." : ""));

            // === 音声生成 ===
            var actualDuration = defaultPerDuration; // デフォルト値
            var audioFootage = null;

            try {
                alert("音声を生成中... (" + indexStr + ")");
                generateSpeech(textContent, audioPath, 0);
                
                // 音声ファイル生成完了を待機
                $.sleep(1000);
                
                // 音声ファイルをインポートして長さを取得
                var audioFile = File(audioPath);
                if (audioFile.exists && audioFile.length > 0) {
                    var audioIO = new ImportOptions(audioFile);
                    audioFootage = app.project.importFile(audioIO);
                    
                    // 音声の長さとデフォルト時間の長い方を採用
                    var audioDuration = audioFootage.duration;
                    actualDuration = Math.max(audioDuration, defaultPerDuration);
                    
                    alert("✅ 音声長さ: " + audioDuration.toFixed(2) + "秒 → セグメント長さ: " + actualDuration.toFixed(2) + "秒");
                } else {
                    alert("⚠️ 音声ファイルが見つからないか空です。デフォルト時間を使用: " + audioPath);
                }
            } catch (audioErr) {
                alert("⚠️ 音声生成エラー (" + indexStr + "): " + audioErr.message + "\nデフォルト時間を使用");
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
                
                alert("✅ 音声追加完了: " + indexStr + ".wav (長さ: " + audioFootage.duration.toFixed(2) + "秒)");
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
