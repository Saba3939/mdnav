import { useState, useEffect } from "react";
import { buildFileTree, FileNode } from "../utils/fs.js";

/** ファイルツリーの取得と状態管理 */
export function useFileTree(rootDir: string) {
  const [tree, setTree] = useState<FileNode[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    buildFileTree(rootDir)
      .then((nodes) => {
        setTree(nodes);
        setLoading(false);
      })
      .catch((err: unknown) => {
        setError(String(err));
        setLoading(false);
      });
  }, [rootDir]);

  return { tree, loading, error };
}

/** ツリーをフラットなリスト（ファイルのみ）に変換 */
export function flattenTree(nodes: FileNode[]): FileNode[] {
  const result: FileNode[] = [];

  function walk(node: FileNode) {
    if (node.type === "file") {
      result.push(node);
    }
    if (node.children) {
      for (const child of node.children) walk(child);
    }
  }

  for (const node of nodes) walk(node);
  return result;
}

/** ツリーをファイル・ディレクトリ含めてフラット化（表示用）。折り畳み済みディレクトリの子はスキップ */
export function flattenAll(nodes: FileNode[], collapsedDirs: Set<string> = new Set()): FileNode[] {
  const result: FileNode[] = [];

  function walk(node: FileNode) {
    result.push(node);
    if (node.children && !collapsedDirs.has(node.path)) {
      for (const child of node.children) walk(child);
    }
  }

  for (const node of nodes) walk(node);
  return result;
}
