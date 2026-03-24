import { glob } from "glob";
import path from "path";
import fs from "fs";

export type FileNode = {
  name: string;
  path: string;
  type: "file" | "dir";
  children?: FileNode[];
  depth: number;
};

/** ディレクトリ内のMarkdownファイルをツリー構造で取得 */
export async function buildFileTree(rootDir: string): Promise<FileNode[]> {
  const files = await glob("**/*.md", {
    cwd: rootDir,
    ignore: ["**/node_modules/**", "**/.git/**"],
  });

  files.sort();

  // パスのセグメントを辿りながらツリーを構築
  const root: FileNode[] = [];

  for (const file of files) {
    const parts = file.split("/");
    let nodes = root;

    for (let i = 0; i < parts.length; i++) {
      const part = parts[i];
      const isLast = i === parts.length - 1;
      const fullPath = path.join(rootDir, parts.slice(0, i + 1).join("/"));

      let existing = nodes.find((n) => n.name === (isLast ? part.replace(/\.md$/, "") : part));

      if (!existing) {
        existing = {
          name: isLast ? part.replace(/\.md$/, "") : part,
          path: fullPath,
          type: isLast ? "file" : "dir",
          children: isLast ? undefined : [],
          depth: i,
        };
        nodes.push(existing);
      }

      if (!isLast) {
        nodes = existing.children!;
      }
    }
  }

  return root;
}

/** MarkdownファイルをUTF-8で読み込む */
export function readFile(filePath: string): string {
  try {
    return fs.readFileSync(filePath, "utf-8");
  } catch {
    return `_ファイルを読み込めませんでした: ${filePath}_`;
  }
}

/** ファイルパスの存在確認 */
export function fileExists(filePath: string): boolean {
  return fs.existsSync(filePath);
}
