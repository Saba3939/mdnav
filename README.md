# mdnav

ターミナル上でMarkdownファイル群をWiki的にブラウジングできるTUIツール。

```
npx mdnav [directory]
```

## スクリーンショット

```
┌─ my-vault ──────────────┐ ┌─ README ─────────────────────────────┐
│ ▾ docs                  │ │                                        │
│   ▶ getting-started     │ │  # Getting Started                     │
│   ▶ api-reference       │ │                                        │
│ ▾ notes                 │ │  Welcome to the docs.                  │
│   ▶ 2024-01-01          │ │  See [API Reference](docs/api.md)      │
│ ▶ README                │ │  or [[notes/2024-01-01]].              │
│                          │ │                                        │
│                          │ │  2 links  (l)                         │
└──────────────────────────┘ └────────────────────────────────────────┘
[tree]  README.md     j/k スクロール  d/u 半ページ  l リンク  Tab 切替  q 終了
```

## インストール

```bash
# グローバルインストール
npm install -g mdnav

# または npx で即試用
npx mdnav
```

## 使い方

```bash
mdnav                   # カレントディレクトリを開く
mdnav ~/my-vault        # 指定ディレクトリを開く
mdnav --help
mdnav --version
```

## キーバインド

| キー | 操作 |
|------|------|
| `j` / `↓` | ツリー移動 / スクロール下 |
| `k` / `↑` | ツリー移動 / スクロール上 |
| `Enter` | ファイルを開く |
| `Tab` | ツリー / ビューア切替 |
| `d` | ビューア半ページ下 |
| `u` | ビューア半ページ上 |
| `l` | リンク一覧を表示（ビューア内） |
| `[` | 閲覧履歴を戻る |
| `]` | 閲覧履歴を進む |
| `q` | 終了 |

## リンクジャンプ

ビューアで `l` を押すとファイル内のリンク一覧が表示されます。
`j/k` で選択 → `Enter` でジャンプ。`Esc` でキャンセル。

対応フォーマット:
- Markdown リンク: `[text](path.md)`
- Wiki リンク: `[[pagename]]` / `[[pagename|display text]]`

## 競合との比較

| ツール | 複数ファイル | リンクジャンプ | TUI |
|--------|------------|--------------|-----|
| **mdnav** | ✅ | ✅ | ✅ |
| glow | ❌（単ファイル） | ❌ | ✅ |
| zk | ✅ | ❌ | ❌ |

## ライセンス

MIT
