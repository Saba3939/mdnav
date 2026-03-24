import React from "react";
import { Box, Text } from "ink";
import { FileNode } from "../utils/fs.js";

type Props = {
  nodes: FileNode[];
  selectedIndex: number;
  flatList: FileNode[];
  focused: boolean;
  visibleHeight: number;
  collapsedDirs: Set<string>;
};

export function FileTree({ nodes, selectedIndex, flatList, focused, visibleHeight, collapsedDirs }: Props) {
  // 折り畳みを反映した表示行リスト
  const rows = buildRows(nodes, collapsedDirs);

  const selectedNode = flatList[selectedIndex] ?? null;
  const selectedRowIndex = selectedNode
    ? rows.findIndex((r) => r.node === selectedNode)
    : 0;
  const scrollOffset = Math.max(0, selectedRowIndex - visibleHeight + 1);

  const visible = rows.slice(scrollOffset, scrollOffset + visibleHeight);

  return (
    <Box flexDirection="column">
      {visible.map((row) => {
        const isSelected = row.node === selectedNode;
        const indent = "  ".repeat(row.node.depth);

        if (row.node.type === "dir") {
          const isCollapsed = collapsedDirs.has(row.node.path);
          return (
            <Text
              key={row.node.path}
              color={isSelected && focused ? "white" : "cyan"}
              backgroundColor={isSelected && focused ? "blue" : undefined}
              dimColor={!isSelected}
              wrap="truncate"
            >
              {indent}{isCollapsed ? "▶" : "▾"} {row.node.name}/
            </Text>
          );
        }

        return (
          <Text
            key={row.node.path}
            backgroundColor={isSelected && focused ? "blue" : undefined}
            color={isSelected ? "white" : "gray"}
            wrap="truncate"
          >
            {indent}  {isSelected ? "▶" : " "} {row.node.name}
          </Text>
        );
      })}
    </Box>
  );
}

type Row = { node: FileNode };

/** ツリーを表示行の配列に変換（折り畳みディレクトリの子はスキップ） */
function buildRows(nodes: FileNode[], collapsedDirs: Set<string>): Row[] {
  const rows: Row[] = [];

  function walk(node: FileNode) {
    rows.push({ node });
    if (node.children && !collapsedDirs.has(node.path)) {
      for (const child of node.children) walk(child);
    }
  }

  for (const node of nodes) walk(node);
  return rows;
}
