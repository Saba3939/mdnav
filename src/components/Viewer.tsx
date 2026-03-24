import React, { useState, useEffect } from "react";
import { Box, Text, useInput } from "ink";

import { renderMarkdownLines, extractLinks, resolveLink, MarkdownLink } from "../utils/markdown.js";
import { readFile } from "../utils/fs.js";

type Props = {
  filePath: string | null;
  focused: boolean;
  viewerWidth: number;
  viewerHeight: number;
  rootDir: string;
  onJump: (path: string) => void;
};

export function Viewer({ filePath, focused, viewerWidth, viewerHeight, rootDir, onJump }: Props) {
  const [scrollTop, setScrollTop] = useState(0);
  const [scrollLeft, setScrollLeft] = useState(0);
  // リンクピッカーモード
  const [linkMode, setLinkMode] = useState(false);
  const [linkIndex, setLinkIndex] = useState(0);

  const raw = filePath ? readFile(filePath) : "";
  const links: MarkdownLink[] = filePath ? extractLinks(raw) : [];
  const lines = filePath ? renderMarkdownLines(raw) : [];

  const halfPage = Math.floor(viewerHeight / 2);
  const maxScrollTop = Math.max(0, lines.length - viewerHeight);
  const maxScrollLeft = Math.max(
    0,
    Math.max(...lines.map((l) => visibleWidth(l))) - viewerWidth
  );

  useEffect(() => {
    setScrollTop(0);
    setScrollLeft(0);
    setLinkMode(false);
    setLinkIndex(0);
  }, [filePath]);

  useInput(
    (input, key) => {
      if (linkMode) {
        if (input === "j" || key.downArrow) {
          setLinkIndex((i) => Math.min(links.length - 1, i + 1));
        } else if (input === "k" || key.upArrow) {
          setLinkIndex((i) => Math.max(0, i - 1));
        } else if (key.return) {
          const link = links[linkIndex];
          if (link && filePath) {
            const resolved = resolveLink(link.href, filePath, rootDir);
            if (resolved) onJump(resolved);
          }
          setLinkMode(false);
        } else if (key.escape || input === "f") {
          setLinkMode(false);
        }
        return;
      }

      // 縦スクロール
      if (input === "j" || key.downArrow) {
        setScrollTop((t) => Math.min(maxScrollTop, t + 1));
      } else if (input === "k" || key.upArrow) {
        setScrollTop((t) => Math.max(0, t - 1));
      } else if (input === "d") {
        setScrollTop((t) => Math.min(maxScrollTop, t + halfPage));
      } else if (input === "u") {
        setScrollTop((t) => Math.max(0, t - halfPage));
      }

      // 横スクロール: h/l または ←/→
      else if (input === "h" || key.leftArrow) {
        setScrollLeft((s) => Math.max(0, s - Math.floor(viewerWidth / 2)));
      } else if (input === "l" || key.rightArrow) {
        setScrollLeft((s) => Math.min(maxScrollLeft, s + Math.floor(viewerWidth / 2)));
      }

      // リンクモード
      else if (input === "f" && links.length > 0) {
        setLinkMode(true);
        setLinkIndex(0);
      }
    },
    { isActive: focused }
  );

  if (!filePath) {
    return (
      <Box flexDirection="column" flexGrow={1} alignItems="center" justifyContent="center">
        <Text dimColor>ファイルを選択してください</Text>
        <Text dimColor>j/k で移動、Enter で開く</Text>
      </Box>
    );
  }

  const clampedTop = Math.min(scrollTop, maxScrollTop);
  const visible = lines.slice(clampedTop, clampedTop + viewerHeight);

  const fileName = filePath.split("/").pop() ?? "";
  const scrollPct = lines.length > viewerHeight
    ? ` ${Math.round((clampedTop / maxScrollTop) * 100)}%`
    : "";
  const hScrollInfo = scrollLeft > 0 ? ` col:${scrollLeft}` : "";

  return (
    <Box
      flexDirection="column"
      flexGrow={1}
      borderStyle="single"
      borderColor={focused ? "blue" : "gray"}
      paddingX={1}
    >
      <Box width={viewerWidth} overflow="hidden">
        <Text bold wrap="truncate" color={focused ? "blue" : "gray"}>
          {fileName}{scrollPct}{hScrollInfo}
          {links.length > 0 && !linkMode ? `  (${links.length} links, f)` : ""}
          {linkMode ? "  [リンクを選択]" : ""}
        </Text>
      </Box>

      {linkMode ? (
        <Box flexDirection="column" width={viewerWidth} overflow="hidden">
          {links.map((link, i) => (
            <Text key={i} wrap="truncate" color={i === linkIndex ? "yellow" : undefined} bold={i === linkIndex}>
              {i === linkIndex ? "▶ " : "  "}
              {link.text}
              {"  "}{link.href}
            </Text>
          ))}
          <Text dimColor>j/k 選択  Enter 開く  Esc キャンセル</Text>
        </Box>
      ) : (
        <Box flexDirection="column" width={viewerWidth} overflow="hidden">
          {visible.map((line, i) => {
            const sliced = displaySlice(line, scrollLeft, scrollLeft + viewerWidth);
            return (
              <Text key={clampedTop + i} wrap="truncate">
                {sliced === "" ? " " : sliced}
              </Text>
            );
          })}
        </Box>
      )}
    </Box>
  );
}

/** ANSIエスケープコードを除いた表示幅を計算 */
function visibleWidth(str: string): number {
  return stripAnsi(str).length;
}

/**
 * ANSIを考慮した表示スライス。
 * start=0 のときはそのまま返し、ink の wrap="truncate" に右端クリップを任せる。
 * 横スクロール中（start>0）はANSI・OSCを除去してプレーンテキストでスライスする。
 */
function displaySlice(str: string, start: number, end: number): string {
  if (start === 0) return str;
  return stripAnsi(str).slice(start, end);
}

/** CSI / OSC / その他エスケープを除去 */
function stripAnsi(str: string): string {
  return str
    // eslint-disable-next-line no-control-regex
    .replace(/\x1b\[[0-9;]*[A-Za-z]/g, "")   // CSI (色・カーソル等)
    // eslint-disable-next-line no-control-regex
    .replace(/\x1b\][^\x07\x1b]*(\x07|\x1b\\)/g, "")  // OSC (ハイパーリンク等)
    // eslint-disable-next-line no-control-regex
    .replace(/\x1b./g, "");                    // その他2文字シーケンス
}
