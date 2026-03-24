import React, { useState, useCallback, useEffect } from "react";
import { Box, Text, useInput, useApp } from "ink";
import { FileTree } from "./components/FileTree.js";
import { Viewer } from "./components/Viewer.js";
import { StatusBar } from "./components/StatusBar.js";
import { useFileTree, flattenTree, flattenAll } from "./hooks/useFileTree.js";
import { useHistory } from "./hooks/useHistory.js";

type Props = {
  rootDir: string;
};

export function App({ rootDir }: Props) {
  const { exit } = useApp();
  const totalRows = process.stdout.rows ?? 24;
  const totalCols = process.stdout.columns ?? 80;
  const treeWidth = 32;
  // ツリー高さ: 全体 - ステータスバー3 - ツリーボーダー2 - タイトル1 - marginTop1
  const treeHeight = totalRows - 7;
  // ビューア高さ: 全体 - ステータスバー3 - ビューアボーダー2 - ヘッダー1
  const viewerHeight = totalRows - 6;
  const { tree, loading, error } = useFileTree(rootDir);
  const [activePane, setActivePane] = useState<"tree" | "viewer">("tree");
  const [treeIndex, setTreeIndex] = useState(0);
  const [collapsedDirs, setCollapsedDirs] = useState<Set<string>>(new Set());
  const [treeVisible, setTreeVisible] = useState(true);
  // ビューア幅: ツリー非表示時は全幅、表示時はツリー分を引く
  const viewerWidth = treeVisible ? totalCols - treeWidth - 4 : totalCols - 4;

  // ツリー読み込み完了時に全ディレクトリを折り畳んだ状態にする
  useEffect(() => {
    if (tree.length === 0) return;
    const dirs = new Set<string>();
    function collectDirs(nodes: typeof tree) {
      for (const node of nodes) {
        if (node.type === "dir") {
          dirs.add(node.path);
          if (node.children) collectDirs(node.children);
        }
      }
    }
    collectDirs(tree);
    setCollapsedDirs(dirs);
  }, [tree]);

  const { current: viewingFile, push, back, forward, canBack, canForward } =
    useHistory(null);

  const flatFiles = flattenTree(tree);
  // ディレクトリも含む表示用フラットリスト（折り畳みを反映）
  const flatAll = flattenAll(tree, collapsedDirs);

  const openFile = useCallback(
    (filePath: string) => {
      push(filePath);
      setActivePane("viewer");
    },
    [push]
  );

  useInput((input, key) => {
    if (input === "q") {
      exit();
      return;
    }

    if (key.tab) {
      if (treeVisible) {
        setActivePane((p) => (p === "tree" ? "viewer" : "tree"));
      }
      return;
    }

    if (input === "b") {
      setTreeVisible((v) => {
        if (v) setActivePane("viewer"); // 非表示にするときビューアにフォーカス
        else setActivePane("tree");     // 表示するときツリーにフォーカス
        return !v;
      });
      return;
    }

    if (input === "[") {
      back();
      return;
    }
    if (input === "]") {
      forward();
      return;
    }

    if (activePane === "tree") {
      if (input === "j" || key.downArrow) {
        setTreeIndex((i) => Math.min(flatAll.length - 1, i + 1));
      } else if (input === "k" || key.upArrow) {
        setTreeIndex((i) => Math.max(0, i - 1));
      } else if (key.return) {
        const node = flatAll[treeIndex];
        if (!node) return;
        if (node.type === "dir") {
          // ディレクトリなら折り畳みトグル
          setCollapsedDirs((prev) => {
            const next = new Set(prev);
            if (next.has(node.path)) {
              next.delete(node.path);
            } else {
              next.add(node.path);
            }
            return next;
          });
        } else {
          openFile(node.path);
        }
      }
    }
  });

  if (loading) {
    return <Text>読み込み中...</Text>;
  }

  if (error) {
    return <Text color="red">エラー: {error}</Text>;
  }

  if (flatFiles.length === 0) {
    return (
      <Text dimColor>
        Markdownファイルが見つかりませんでした: {rootDir}
      </Text>
    );
  }

  return (
    <Box flexDirection="column" height={totalRows}>
      <Box height={totalRows - 3}>
        {/* 左ペイン: ファイルツリー（b で表示/非表示） */}
        {treeVisible && (
          <Box
            width={32}
            flexDirection="column"
            borderStyle="single"
            borderColor={activePane === "tree" ? "blue" : "gray"}
            paddingX={1}
            overflow="hidden"
          >
            <Text bold color={activePane === "tree" ? "blue" : "gray"}>
              {rootDir.split("/").pop() ?? rootDir}
            </Text>
            <Box marginTop={1}>
              <FileTree
                nodes={tree}
                selectedIndex={treeIndex}
                flatList={flatAll}
                focused={activePane === "tree"}
                visibleHeight={treeHeight}
                collapsedDirs={collapsedDirs}
              />
            </Box>
          </Box>
        )}

        {/* 右ペイン: ビューア */}
        <Box flexGrow={1} flexDirection="column" overflow="hidden">
          <Viewer
            filePath={viewingFile}
            focused={activePane === "viewer"}
            viewerWidth={viewerWidth}
            viewerHeight={viewerHeight}
            rootDir={rootDir}
            onJump={openFile}
          />
        </Box>
      </Box>

      <StatusBar
        filePath={viewingFile}
        canBack={canBack}
        canForward={canForward}
        activePane={activePane}
      />
    </Box>
  );
}
