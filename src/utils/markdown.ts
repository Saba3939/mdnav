import { marked } from "marked";
import { markedTerminal } from "marked-terminal";
import chalk from "chalk";
import path from "path";

marked.use(markedTerminal() as Parameters<typeof marked.use>[0]);

// コードブロックを視認しやすい枠付きスタイルで上書き
marked.use({
  renderer: {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    code(tokenOrCode: any, langArg?: string) {
      // marked v12: token object / 旧API: (codeString, lang) の両方に対応
      const text: string = typeof tokenOrCode === "string"
        ? tokenOrCode
        : (tokenOrCode.text ?? tokenOrCode.raw ?? "");
      const language = (typeof tokenOrCode === "string"
        ? (langArg ?? "")
        : (tokenOrCode.lang ?? "")
      ).split(/\s/)[0];
      const lines = text.split("\n");
      // 末尾の空行を除去
      while (lines.length > 0 && lines[lines.length - 1].trim() === "") lines.pop();

      const BAR_WIDTH = 24;
      const header = language
        ? chalk.dim("  ┌─ ") + chalk.cyan.bold(language) + chalk.dim(" " + "─".repeat(Math.max(2, BAR_WIDTH - language.length - 2)))
        : chalk.dim("  ┌" + "─".repeat(BAR_WIDTH));
      const body = lines.map((l) => chalk.dim("  │ ") + chalk.greenBright(l)).join("\n");
      const footer = chalk.dim("  └" + "─".repeat(BAR_WIDTH));

      return "\n" + header + "\n" + body + "\n" + footer + "\n\n";
    },
  },
});

/** MarkdownをANSIエスケープコード付きの文字列に変換 */
export function renderMarkdown(content: string): string {
  return marked(content) as string;
}

/** レンダリング結果を行に分割（スクロール用） */
export function renderMarkdownLines(content: string): string[] {
  const rendered = renderMarkdown(content);
  const lines = rendered.split("\n");

  // 連続する空行を1行に圧縮し、末尾の空行を除去
  // また、長すぎるHR行（---が続く行）を40文字に切り詰める
  const hrPattern = /^[\s\x1b\[[0-9;]*m]*[-─═]+[\s\x1b\[[0-9;]*m]*$/; // eslint-disable-line no-control-regex
  const result: string[] = [];
  let blankCount = 0;
  for (let line of lines) {
    // ANSIコードを除いた内容が全部ダッシュ系ならHRとして短縮
    const plain = line.replace(/\x1b\[[0-9;]*m/g, ""); // eslint-disable-line no-control-regex
    if (plain.trim().length > 10 && /^[-─═\s]+$/.test(plain.trim())) {
      line = "─".repeat(40);
    }

    const isBlank = plain.trim() === "";
    if (isBlank) {
      blankCount++;
      // 連続する空行は1行に圧縮
      if (blankCount === 1) result.push("");
    } else {
      blankCount = 0;
      result.push(line);
    }
  }
  // 末尾の空行を除去
  while (result.length > 0 && result[result.length - 1] === "") {
    result.pop();
  }

  return result;
}

/** Markdown内のリンクを抽出して返す */
export type MarkdownLink = {
  text: string;
  href: string;
  line: number;
};

export function extractLinks(content: string): MarkdownLink[] {
  const links: MarkdownLink[] = [];
  const lines = content.split("\n");

  const mdLinkRegex = /\[([^\]]+)\]\(([^)]+)\)/g;
  const wikiLinkRegex = /\[\[([^\]|]+)(?:\|([^\]]+))?\]\]/g;

  lines.forEach((line, index) => {
    let match;
    while ((match = mdLinkRegex.exec(line)) !== null) {
      links.push({ text: match[1], href: match[2], line: index });
    }
    while ((match = wikiLinkRegex.exec(line)) !== null) {
      links.push({
        text: match[2] ?? match[1],
        href: match[1] + ".md",
        line: index,
      });
    }
  });

  return links;
}

/** 相対パスのリンクを絶対パスに解決する */
export function resolveLink(
  href: string,
  currentFile: string,
  rootDir: string
): string | null {
  if (href.startsWith("#")) return null;

  // obsidian://open?vault=xxx&file=path/to/file.md
  if (href.startsWith("obsidian://")) {
    try {
      const url = new URL(href);
      const file = url.searchParams.get("file");
      if (!file || !rootDir) return null;
      const normalized = file.endsWith(".md") ? file : file + ".md";
      return path.resolve(rootDir, normalized);
    } catch {
      return null;
    }
  }

  if (href.includes("://")) return null;

  const normalized = href.endsWith(".md") ? href : href + ".md";
  return path.resolve(path.dirname(currentFile), normalized);
}
