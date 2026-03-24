#!/usr/bin/env node
import React from "react";
import { render } from "ink";
import { App } from "./App.js";
import path from "path";

const args = process.argv.slice(2);

// --help
if (args.includes("--help") || args.includes("-h")) {
  console.log(`
mdnav - ターミナルMarkdownナビゲーター

使い方:
  mdnav [directory]   指定ディレクトリのMarkdownを閲覧（省略時はカレント）

オプション:
  --help, -h     このヘルプを表示
  --version, -v  バージョンを表示

キーバインド:
  j / ↓     下に移動
  k / ↑     上に移動
  h / ←     ビューア横スクロール左
  l / →     ビューア横スクロール右
  d         ビューア半ページ下
  u         ビューア半ページ上
  Enter     ファイルを開く / フォルダの折り畳み・展開
  b         ファイルツリーの表示/非表示
  Tab       ツリー/ビューア ペイン切替
  f         リンク一覧を表示（ビューア内）
  [         履歴を戻る
  ]         履歴を進む
  q         終了
`);
  process.exit(0);
}

// --version
if (args.includes("--version") || args.includes("-v")) {
  console.log("0.1.0");
  process.exit(0);
}

// 起動ディレクトリの解決
const targetDir = args[0]
  ? path.resolve(process.cwd(), args[0])
  : process.cwd();

render(<App rootDir={targetDir} />);
