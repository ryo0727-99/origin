#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
gTTS Audio Generator for Adobe After Effects
テキストファイルから音声ファイルを生成するスタンドアロンスクリプト

使用方法:
    python gtts_generator.py <text_file_path> <output_audio_path> [language]

引数:
    text_file_path: 読み上げるテキストファイルのパス
    output_audio_path: 出力する音声ファイルのパス (.mp3)
    language: 言語コード (デフォルト: 'ja' 日本語)

依存関係:
    pip install gtts
"""

import sys
import os
import argparse
import logging
import tempfile
from pathlib import Path
from typing import Optional

try:
    from gtts import gTTS
    GTTS_AVAILABLE = True
except ImportError:
    GTTS_AVAILABLE = False

# ログファイルを一時ディレクトリに配置
log_dir = Path(tempfile.gettempdir()) / "gtts_generator"
log_dir.mkdir(exist_ok=True)
log_file = log_dir / "gtts_generator.log"

# ログ設定
logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(levelname)s - %(message)s',
    handlers=[
        logging.FileHandler(log_file, encoding='utf-8'),
        logging.StreamHandler(sys.stdout)
    ]
)
logger = logging.getLogger(__name__)

class GTTSGenerator:
    """gTTSを使用した音声生成クラス"""
    
    def __init__(self, language: str = 'ja'):
        """
        初期化
        
        Args:
            language: 言語コード (デフォルト: 'ja')
        """
        self.language = language
        self.max_text_length = 5000  # gTTSの制限を考慮
        
    def preprocess_text(self, text: str) -> str:
        """
        テキストの前処理
        
        Args:
            text: 元のテキスト
            
        Returns:
            前処理済みのテキスト
        """
        # 改行を削除してスペースに変換
        text = text.replace('\r\n', ' ').replace('\n', ' ').replace('\r', ' ')
        
        # 連続するスペースを単一スペースに変換
        text = ' '.join(text.split())
        
        # 先頭と末尾の空白を削除
        text = text.strip()
        
        # 長すぎるテキストは制限
        if len(text) > self.max_text_length:
            logger.warning(f"テキストが長すぎます ({len(text)}文字)。{self.max_text_length}文字に制限します。")
            text = text[:self.max_text_length] + "..."
        
        # 空のテキストチェック
        if not text:
            raise ValueError("テキストが空です")
            
        return text
    
    def read_text_file(self, file_path: str) -> str:
        """
        テキストファイルを読み込む
        
        Args:
            file_path: テキストファイルのパス
            
        Returns:
            ファイルの内容
            
        Raises:
            FileNotFoundError: ファイルが存在しない場合
            ValueError: ファイルが読み込めない場合
        """
        path = Path(file_path)
        
        if not path.exists():
            raise FileNotFoundError(f"テキストファイルが見つかりません: {file_path}")
        
        # 複数のエンコーディングを試行
        encodings = ['utf-8', 'shift_jis', 'cp932', 'euc-jp']
        
        for encoding in encodings:
            try:
                with open(path, 'r', encoding=encoding) as f:
                    content = f.read()
                logger.info(f"ファイルを {encoding} エンコーディングで読み込みました: {file_path}")
                return content
            except UnicodeDecodeError:
                continue
        
        raise ValueError(f"テキストファイルを読み込めませんでした: {file_path}")
    
    def generate_audio(self, text: str, output_path: str) -> bool:
        """
        テキストから音声ファイルを生成
        
        Args:
            text: 読み上げるテキスト
            output_path: 出力する音声ファイルのパス
            
        Returns:
            成功した場合True、失敗した場合False
        """
        if not GTTS_AVAILABLE:
            logger.error("gTTSライブラリがインストールされていません。'pip install gtts' を実行してください。")
            print("ERROR: gTTS not available")
            return False
        
        try:
            # 現在の作業ディレクトリをログ出力（デバッグ用）
            logger.info(f"現在の作業ディレクトリ: {os.getcwd()}")
            
            # 出力ディレクトリを作成
            output_dir = Path(output_path).parent
            output_dir.mkdir(parents=True, exist_ok=True)
            
            # 既存ファイルを削除
            if Path(output_path).exists():
                Path(output_path).unlink()
                logger.info(f"既存ファイルを削除しました: {output_path}")
            
            # テキスト前処理
            processed_text = self.preprocess_text(text)
            logger.info(f"処理するテキスト ({len(processed_text)}文字): {processed_text[:100]}...")
            
            # gTTSで音声生成
            logger.info(f"音声を生成中... (言語: {self.language})")
            tts = gTTS(text=processed_text, lang=self.language, slow=False)
            
            # 音声ファイルを保存
            logger.info(f"音声ファイルを保存中: {output_path}")
            tts.save(output_path)
            
            # ファイル確認
            if not Path(output_path).exists():
                logger.error("音声ファイルが作成されませんでした")
                print("ERROR: Audio file not created")
                return False
            
            file_size = Path(output_path).stat().st_size
            if file_size == 0:
                logger.error("音声ファイルが空です")
                Path(output_path).unlink()
                print("ERROR: Audio file is empty")
                return False
            
            logger.info(f"音声生成完了: {output_path} ({file_size} bytes)")
            print(f"SUCCESS: Generated {file_size} bytes")
            return True
            
        except Exception as e:
            logger.error(f"音声生成エラー: {str(e)}")
            print(f"ERROR: {str(e)}")
            return False
    
    def generate_from_file(self, text_file_path: str, output_path: str) -> bool:
        """
        テキストファイルから音声ファイルを生成
        
        Args:
            text_file_path: テキストファイルのパス
            output_path: 出力する音声ファイルのパス
            
        Returns:
            成功した場合True、失敗した場合False
        """
        try:
            # 引数の絶対パスを確認
            logger.info(f"テキストファイルパス: {os.path.abspath(text_file_path)}")
            logger.info(f"出力パス: {os.path.abspath(output_path)}")
            
            # テキストファイル読み込み
            text = self.read_text_file(text_file_path)
            
            # 音声生成
            return self.generate_audio(text, output_path)
            
        except Exception as e:
            logger.error(f"処理エラー: {str(e)}")
            print(f"ERROR: {str(e)}")
            return False

def main():
    """メイン関数"""
    parser = argparse.ArgumentParser(
        description='テキストファイルから音声ファイルを生成します',
        formatter_class=argparse.RawDescriptionHelpFormatter,
        epilog="""
使用例:
    python gtts_generator.py input.txt output.mp3
    python gtts_generator.py input.txt output.mp3 --language en
    python gtts_generator.py input.txt output.mp3 -l ja
        """
    )
    
    parser.add_argument(
        'text_file', 
        help='読み上げるテキストファイルのパス'
    )
    
    parser.add_argument(
        'output_file',
        help='出力する音声ファイルのパス (.mp3)'
    )
    
    parser.add_argument(
        '-l', '--language',
        default='ja',
        help='言語コード (デフォルト: ja)'
    )
    
    parser.add_argument(
        '--verbose', '-v',
        action='store_true',
        help='詳細ログを表示'
    )
    
    args = parser.parse_args()
    
    # ログレベル設定
    if args.verbose:
        logging.getLogger().setLevel(logging.DEBUG)
    
    # スタートアップ情報を出力
    print(f"GTTS_GENERATOR_START")
    print(f"Arguments: {sys.argv}")
    print(f"Working Directory: {os.getcwd()}")
    print(f"Log File: {log_file}")
    
    # 引数確認
    logger.info(f"=== gTTS Generator 開始 ===")
    logger.info(f"Python version: {sys.version}")
    logger.info(f"gTTS available: {GTTS_AVAILABLE}")
    logger.info(f"テキストファイル: {args.text_file}")
    logger.info(f"出力ファイル: {args.output_file}")
    logger.info(f"言語: {args.language}")
    
    # 音声生成実行
    generator = GTTSGenerator(language=args.language)
    success = generator.generate_from_file(args.text_file, args.output_file)
    
    if success:
        print("GTTS_GENERATOR_SUCCESS")
        logger.info("=== gTTS Generator 完了（成功） ===")
        sys.exit(0)
    else:
        print("GTTS_GENERATOR_FAILED")
        logger.info("=== gTTS Generator 完了（失敗） ===")
        sys.exit(1)

if __name__ == "__main__":
    main()