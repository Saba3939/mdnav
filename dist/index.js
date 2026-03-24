#!/usr/bin/env node

// src/index.tsx
import { render } from "ink";

// src/App.tsx
import { useState as useState4, useCallback as useCallback2, useEffect as useEffect3 } from "react";
import { Box as Box4, Text as Text4, useInput as useInput2, useApp } from "ink";

// src/components/FileTree.tsx
import { Box, Text } from "ink";
import { jsx, jsxs } from "react/jsx-runtime";
function FileTree({ nodes, selectedIndex, flatList, focused, visibleHeight, collapsedDirs }) {
  const rows = buildRows(nodes, collapsedDirs);
  const selectedNode = flatList[selectedIndex] ?? null;
  const selectedRowIndex = selectedNode ? rows.findIndex((r) => r.node === selectedNode) : 0;
  const scrollOffset = Math.max(0, selectedRowIndex - visibleHeight + 1);
  const visible = rows.slice(scrollOffset, scrollOffset + visibleHeight);
  return /* @__PURE__ */ jsx(Box, { flexDirection: "column", children: visible.map((row) => {
    const isSelected = row.node === selectedNode;
    const indent = "  ".repeat(row.node.depth);
    if (row.node.type === "dir") {
      const isCollapsed = collapsedDirs.has(row.node.path);
      return /* @__PURE__ */ jsxs(
        Text,
        {
          color: isSelected && focused ? "white" : "cyan",
          backgroundColor: isSelected && focused ? "blue" : void 0,
          dimColor: !isSelected,
          wrap: "truncate",
          children: [
            indent,
            isCollapsed ? "\u25B6" : "\u25BE",
            " ",
            row.node.name,
            "/"
          ]
        },
        row.node.path
      );
    }
    return /* @__PURE__ */ jsxs(
      Text,
      {
        backgroundColor: isSelected && focused ? "blue" : void 0,
        color: isSelected ? "white" : "gray",
        wrap: "truncate",
        children: [
          indent,
          "  ",
          isSelected ? "\u25B6" : " ",
          " ",
          row.node.name
        ]
      },
      row.node.path
    );
  }) });
}
function buildRows(nodes, collapsedDirs) {
  const rows = [];
  function walk(node) {
    rows.push({ node });
    if (node.children && !collapsedDirs.has(node.path)) {
      for (const child of node.children) walk(child);
    }
  }
  for (const node of nodes) walk(node);
  return rows;
}

// src/components/Viewer.tsx
import { useState, useEffect } from "react";
import { Box as Box2, Text as Text2, useInput } from "ink";

// src/utils/markdown.ts
import { marked } from "marked";
import { markedTerminal } from "marked-terminal";
import chalk from "chalk";
import path from "path";
marked.use(markedTerminal());
marked.use({
  renderer: {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    code(tokenOrCode, langArg) {
      const text = typeof tokenOrCode === "string" ? tokenOrCode : tokenOrCode.text ?? tokenOrCode.raw ?? "";
      const language = (typeof tokenOrCode === "string" ? langArg ?? "" : tokenOrCode.lang ?? "").split(/\s/)[0];
      const lines = text.split("\n");
      while (lines.length > 0 && lines[lines.length - 1].trim() === "") lines.pop();
      const BAR_WIDTH = 24;
      const header = language ? chalk.dim("  \u250C\u2500 ") + chalk.cyan.bold(language) + chalk.dim(" " + "\u2500".repeat(Math.max(2, BAR_WIDTH - language.length - 2))) : chalk.dim("  \u250C" + "\u2500".repeat(BAR_WIDTH));
      const body = lines.map((l) => chalk.dim("  \u2502 ") + chalk.greenBright(l)).join("\n");
      const footer = chalk.dim("  \u2514" + "\u2500".repeat(BAR_WIDTH));
      return "\n" + header + "\n" + body + "\n" + footer + "\n\n";
    }
  }
});
function renderMarkdown(content) {
  return marked(content);
}
function renderMarkdownLines(content) {
  const rendered = renderMarkdown(content);
  const lines = rendered.split("\n");
  const hrPattern = /^[\s\x1b\[[0-9;]*m]*[-─═]+[\s\x1b\[[0-9;]*m]*$/;
  const result = [];
  let blankCount = 0;
  for (let line of lines) {
    const plain = line.replace(/\x1b\[[0-9;]*m/g, "");
    if (plain.trim().length > 10 && /^[-─═\s]+$/.test(plain.trim())) {
      line = "\u2500".repeat(40);
    }
    const isBlank = plain.trim() === "";
    if (isBlank) {
      blankCount++;
      if (blankCount === 1) result.push("");
    } else {
      blankCount = 0;
      result.push(line);
    }
  }
  while (result.length > 0 && result[result.length - 1] === "") {
    result.pop();
  }
  return result;
}
function extractLinks(content) {
  const links = [];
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
        line: index
      });
    }
  });
  return links;
}
function resolveLink(href, currentFile, rootDir) {
  if (href.startsWith("#")) return null;
  if (href.startsWith("obsidian://")) {
    try {
      const url = new URL(href);
      const file = url.searchParams.get("file");
      if (!file || !rootDir) return null;
      const normalized2 = file.endsWith(".md") ? file : file + ".md";
      return path.resolve(rootDir, normalized2);
    } catch {
      return null;
    }
  }
  if (href.includes("://")) return null;
  const normalized = href.endsWith(".md") ? href : href + ".md";
  return path.resolve(path.dirname(currentFile), normalized);
}

// src/utils/fs.ts
import { glob } from "glob";
import path2 from "path";
import fs from "fs";
async function buildFileTree(rootDir) {
  const files = await glob("**/*.md", {
    cwd: rootDir,
    ignore: ["**/node_modules/**", "**/.git/**"]
  });
  files.sort();
  const root = [];
  for (const file of files) {
    const parts = file.split("/");
    let nodes = root;
    for (let i = 0; i < parts.length; i++) {
      const part = parts[i];
      const isLast = i === parts.length - 1;
      const fullPath = path2.join(rootDir, parts.slice(0, i + 1).join("/"));
      let existing = nodes.find((n) => n.name === (isLast ? part.replace(/\.md$/, "") : part));
      if (!existing) {
        existing = {
          name: isLast ? part.replace(/\.md$/, "") : part,
          path: fullPath,
          type: isLast ? "file" : "dir",
          children: isLast ? void 0 : [],
          depth: i
        };
        nodes.push(existing);
      }
      if (!isLast) {
        nodes = existing.children;
      }
    }
  }
  return root;
}
function readFile(filePath) {
  try {
    return fs.readFileSync(filePath, "utf-8");
  } catch {
    return `_\u30D5\u30A1\u30A4\u30EB\u3092\u8AAD\u307F\u8FBC\u3081\u307E\u305B\u3093\u3067\u3057\u305F: ${filePath}_`;
  }
}

// src/components/Viewer.tsx
import { jsx as jsx2, jsxs as jsxs2 } from "react/jsx-runtime";
function Viewer({ filePath, focused, viewerWidth, viewerHeight, rootDir, onJump }) {
  const [scrollTop, setScrollTop] = useState(0);
  const [scrollLeft, setScrollLeft] = useState(0);
  const [linkMode, setLinkMode] = useState(false);
  const [linkIndex, setLinkIndex] = useState(0);
  const raw = filePath ? readFile(filePath) : "";
  const links = filePath ? extractLinks(raw) : [];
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
      if (input === "j" || key.downArrow) {
        setScrollTop((t) => Math.min(maxScrollTop, t + 1));
      } else if (input === "k" || key.upArrow) {
        setScrollTop((t) => Math.max(0, t - 1));
      } else if (input === "d") {
        setScrollTop((t) => Math.min(maxScrollTop, t + halfPage));
      } else if (input === "u") {
        setScrollTop((t) => Math.max(0, t - halfPage));
      } else if (input === "h" || key.leftArrow) {
        setScrollLeft((s) => Math.max(0, s - Math.floor(viewerWidth / 2)));
      } else if (input === "l" || key.rightArrow) {
        setScrollLeft((s) => Math.min(maxScrollLeft, s + Math.floor(viewerWidth / 2)));
      } else if (input === "f" && links.length > 0) {
        setLinkMode(true);
        setLinkIndex(0);
      }
    },
    { isActive: focused }
  );
  if (!filePath) {
    return /* @__PURE__ */ jsxs2(Box2, { flexDirection: "column", flexGrow: 1, alignItems: "center", justifyContent: "center", children: [
      /* @__PURE__ */ jsx2(Text2, { dimColor: true, children: "\u30D5\u30A1\u30A4\u30EB\u3092\u9078\u629E\u3057\u3066\u304F\u3060\u3055\u3044" }),
      /* @__PURE__ */ jsx2(Text2, { dimColor: true, children: "j/k \u3067\u79FB\u52D5\u3001Enter \u3067\u958B\u304F" })
    ] });
  }
  const clampedTop = Math.min(scrollTop, maxScrollTop);
  const visible = lines.slice(clampedTop, clampedTop + viewerHeight);
  const fileName = filePath.split("/").pop() ?? "";
  const scrollPct = lines.length > viewerHeight ? ` ${Math.round(clampedTop / maxScrollTop * 100)}%` : "";
  const hScrollInfo = scrollLeft > 0 ? ` col:${scrollLeft}` : "";
  return /* @__PURE__ */ jsxs2(
    Box2,
    {
      flexDirection: "column",
      flexGrow: 1,
      borderStyle: "single",
      borderColor: focused ? "blue" : "gray",
      paddingX: 1,
      children: [
        /* @__PURE__ */ jsx2(Box2, { width: viewerWidth, overflow: "hidden", children: /* @__PURE__ */ jsxs2(Text2, { bold: true, wrap: "truncate", color: focused ? "blue" : "gray", children: [
          fileName,
          scrollPct,
          hScrollInfo,
          links.length > 0 && !linkMode ? `  (${links.length} links, f)` : "",
          linkMode ? "  [\u30EA\u30F3\u30AF\u3092\u9078\u629E]" : ""
        ] }) }),
        linkMode ? /* @__PURE__ */ jsxs2(Box2, { flexDirection: "column", width: viewerWidth, overflow: "hidden", children: [
          links.map((link, i) => /* @__PURE__ */ jsxs2(Text2, { wrap: "truncate", color: i === linkIndex ? "yellow" : void 0, bold: i === linkIndex, children: [
            i === linkIndex ? "\u25B6 " : "  ",
            link.text,
            "  ",
            link.href
          ] }, i)),
          /* @__PURE__ */ jsx2(Text2, { dimColor: true, children: "j/k \u9078\u629E  Enter \u958B\u304F  Esc \u30AD\u30E3\u30F3\u30BB\u30EB" })
        ] }) : /* @__PURE__ */ jsx2(Box2, { flexDirection: "column", width: viewerWidth, overflow: "hidden", children: visible.map((line, i) => {
          const sliced = displaySlice(line, scrollLeft, scrollLeft + viewerWidth);
          return /* @__PURE__ */ jsx2(Text2, { wrap: "truncate", children: sliced === "" ? " " : sliced }, clampedTop + i);
        }) })
      ]
    }
  );
}
function visibleWidth(str) {
  return stripAnsi(str).length;
}
function displaySlice(str, start, end) {
  if (start === 0) return str;
  return stripAnsi(str).slice(start, end);
}
function stripAnsi(str) {
  return str.replace(/\x1b\[[0-9;]*[A-Za-z]/g, "").replace(/\x1b\][^\x07\x1b]*(\x07|\x1b\\)/g, "").replace(/\x1b./g, "");
}

// src/components/StatusBar.tsx
import { Box as Box3, Text as Text3 } from "ink";
import { jsxs as jsxs3 } from "react/jsx-runtime";
function StatusBar({ filePath, canBack, canForward, activePane }) {
  const fileName = filePath ? filePath.split("/").pop() : "";
  return /* @__PURE__ */ jsxs3(
    Box3,
    {
      borderStyle: "single",
      borderColor: "gray",
      paddingX: 1,
      justifyContent: "space-between",
      children: [
        /* @__PURE__ */ jsxs3(Text3, { dimColor: true, children: [
          activePane === "tree" ? "[tree]" : "[viewer]",
          fileName ? `  ${fileName}` : ""
        ] }),
        /* @__PURE__ */ jsxs3(Text3, { dimColor: true, children: [
          activePane === "tree" ? "j/k \u79FB\u52D5  Enter \u958B\u304F" : "j/k\u2191\u2193  d/u \u534A\u30DA\u30FC\u30B8  h/l\u2190\u2192 \u6A2A\u79FB\u52D5  f \u30EA\u30F3\u30AF",
          "  Tab \u5207\u66FF",
          canBack ? "  [ \u623B\u308B" : "",
          canForward ? "  ] \u9032\u3080" : "",
          "  q \u7D42\u4E86"
        ] })
      ]
    }
  );
}

// src/hooks/useFileTree.ts
import { useState as useState2, useEffect as useEffect2 } from "react";
function useFileTree(rootDir) {
  const [tree, setTree] = useState2([]);
  const [loading, setLoading] = useState2(true);
  const [error, setError] = useState2(null);
  useEffect2(() => {
    buildFileTree(rootDir).then((nodes) => {
      setTree(nodes);
      setLoading(false);
    }).catch((err) => {
      setError(String(err));
      setLoading(false);
    });
  }, [rootDir]);
  return { tree, loading, error };
}
function flattenTree(nodes) {
  const result = [];
  function walk(node) {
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
function flattenAll(nodes, collapsedDirs = /* @__PURE__ */ new Set()) {
  const result = [];
  function walk(node) {
    result.push(node);
    if (node.children && !collapsedDirs.has(node.path)) {
      for (const child of node.children) walk(child);
    }
  }
  for (const node of nodes) walk(node);
  return result;
}

// src/hooks/useHistory.ts
import { useState as useState3, useCallback, useRef } from "react";
function useHistory(initial) {
  const [history, setHistory] = useState3(initial ? [initial] : []);
  const [index, setIndex] = useState3(initial ? 0 : -1);
  const indexRef = useRef(index);
  indexRef.current = index;
  const current = index >= 0 ? history[index] ?? null : null;
  const push = useCallback((filePath) => {
    setHistory((prev) => {
      const next = prev.slice(0, indexRef.current + 1);
      next.push(filePath);
      setIndex(next.length - 1);
      return next;
    });
  }, []);
  const back = useCallback(() => {
    setIndex((i) => Math.max(0, i - 1));
  }, []);
  const forward = useCallback(() => {
    setHistory((prev) => {
      setIndex((i) => Math.min(prev.length - 1, i + 1));
      return prev;
    });
  }, []);
  const canBack = index > 0;
  const canForward = index >= 0 && index < history.length - 1;
  return { current, push, back, forward, canBack, canForward };
}

// src/App.tsx
import { jsx as jsx3, jsxs as jsxs4 } from "react/jsx-runtime";
function App({ rootDir }) {
  const { exit } = useApp();
  const totalRows = process.stdout.rows ?? 24;
  const totalCols = process.stdout.columns ?? 80;
  const treeWidth = 32;
  const treeHeight = totalRows - 7;
  const viewerHeight = totalRows - 6;
  const { tree, loading, error } = useFileTree(rootDir);
  const [activePane, setActivePane] = useState4("tree");
  const [treeIndex, setTreeIndex] = useState4(0);
  const [collapsedDirs, setCollapsedDirs] = useState4(/* @__PURE__ */ new Set());
  const [treeVisible, setTreeVisible] = useState4(true);
  const viewerWidth = treeVisible ? totalCols - treeWidth - 4 : totalCols - 4;
  useEffect3(() => {
    if (tree.length === 0) return;
    const dirs = /* @__PURE__ */ new Set();
    function collectDirs(nodes) {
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
  const { current: viewingFile, push, back, forward, canBack, canForward } = useHistory(null);
  const flatFiles = flattenTree(tree);
  const flatAll = flattenAll(tree, collapsedDirs);
  const openFile = useCallback2(
    (filePath) => {
      push(filePath);
      setActivePane("viewer");
    },
    [push]
  );
  useInput2((input, key) => {
    if (input === "q") {
      exit();
      return;
    }
    if (key.tab) {
      if (treeVisible) {
        setActivePane((p) => p === "tree" ? "viewer" : "tree");
      }
      return;
    }
    if (input === "b") {
      setTreeVisible((v) => {
        if (v) setActivePane("viewer");
        else setActivePane("tree");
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
    return /* @__PURE__ */ jsx3(Text4, { children: "\u8AAD\u307F\u8FBC\u307F\u4E2D..." });
  }
  if (error) {
    return /* @__PURE__ */ jsxs4(Text4, { color: "red", children: [
      "\u30A8\u30E9\u30FC: ",
      error
    ] });
  }
  if (flatFiles.length === 0) {
    return /* @__PURE__ */ jsxs4(Text4, { dimColor: true, children: [
      "Markdown\u30D5\u30A1\u30A4\u30EB\u304C\u898B\u3064\u304B\u308A\u307E\u305B\u3093\u3067\u3057\u305F: ",
      rootDir
    ] });
  }
  return /* @__PURE__ */ jsxs4(Box4, { flexDirection: "column", height: totalRows, children: [
    /* @__PURE__ */ jsxs4(Box4, { height: totalRows - 3, children: [
      treeVisible && /* @__PURE__ */ jsxs4(
        Box4,
        {
          width: 32,
          flexDirection: "column",
          borderStyle: "single",
          borderColor: activePane === "tree" ? "blue" : "gray",
          paddingX: 1,
          overflow: "hidden",
          children: [
            /* @__PURE__ */ jsx3(Text4, { bold: true, color: activePane === "tree" ? "blue" : "gray", children: rootDir.split("/").pop() ?? rootDir }),
            /* @__PURE__ */ jsx3(Box4, { marginTop: 1, children: /* @__PURE__ */ jsx3(
              FileTree,
              {
                nodes: tree,
                selectedIndex: treeIndex,
                flatList: flatAll,
                focused: activePane === "tree",
                visibleHeight: treeHeight,
                collapsedDirs
              }
            ) })
          ]
        }
      ),
      /* @__PURE__ */ jsx3(Box4, { flexGrow: 1, flexDirection: "column", overflow: "hidden", children: /* @__PURE__ */ jsx3(
        Viewer,
        {
          filePath: viewingFile,
          focused: activePane === "viewer",
          viewerWidth,
          viewerHeight,
          rootDir,
          onJump: openFile
        }
      ) })
    ] }),
    /* @__PURE__ */ jsx3(
      StatusBar,
      {
        filePath: viewingFile,
        canBack,
        canForward,
        activePane
      }
    )
  ] });
}

// src/index.tsx
import path3 from "path";
import { jsx as jsx4 } from "react/jsx-runtime";
var args = process.argv.slice(2);
if (args.includes("--help") || args.includes("-h")) {
  console.log(`
mdnav - \u30BF\u30FC\u30DF\u30CA\u30EBMarkdown\u30CA\u30D3\u30B2\u30FC\u30BF\u30FC

\u4F7F\u3044\u65B9:
  mdnav [directory]   \u6307\u5B9A\u30C7\u30A3\u30EC\u30AF\u30C8\u30EA\u306EMarkdown\u3092\u95B2\u89A7\uFF08\u7701\u7565\u6642\u306F\u30AB\u30EC\u30F3\u30C8\uFF09

\u30AA\u30D7\u30B7\u30E7\u30F3:
  --help, -h     \u3053\u306E\u30D8\u30EB\u30D7\u3092\u8868\u793A
  --version, -v  \u30D0\u30FC\u30B8\u30E7\u30F3\u3092\u8868\u793A

\u30AD\u30FC\u30D0\u30A4\u30F3\u30C9:
  j / \u2193     \u4E0B\u306B\u79FB\u52D5
  k / \u2191     \u4E0A\u306B\u79FB\u52D5
  h / \u2190     \u30D3\u30E5\u30FC\u30A2\u6A2A\u30B9\u30AF\u30ED\u30FC\u30EB\u5DE6
  l / \u2192     \u30D3\u30E5\u30FC\u30A2\u6A2A\u30B9\u30AF\u30ED\u30FC\u30EB\u53F3
  d         \u30D3\u30E5\u30FC\u30A2\u534A\u30DA\u30FC\u30B8\u4E0B
  u         \u30D3\u30E5\u30FC\u30A2\u534A\u30DA\u30FC\u30B8\u4E0A
  Enter     \u30D5\u30A1\u30A4\u30EB\u3092\u958B\u304F / \u30D5\u30A9\u30EB\u30C0\u306E\u6298\u308A\u7573\u307F\u30FB\u5C55\u958B
  b         \u30D5\u30A1\u30A4\u30EB\u30C4\u30EA\u30FC\u306E\u8868\u793A/\u975E\u8868\u793A
  Tab       \u30C4\u30EA\u30FC/\u30D3\u30E5\u30FC\u30A2 \u30DA\u30A4\u30F3\u5207\u66FF
  f         \u30EA\u30F3\u30AF\u4E00\u89A7\u3092\u8868\u793A\uFF08\u30D3\u30E5\u30FC\u30A2\u5185\uFF09
  [         \u5C65\u6B74\u3092\u623B\u308B
  ]         \u5C65\u6B74\u3092\u9032\u3080
  q         \u7D42\u4E86
`);
  process.exit(0);
}
if (args.includes("--version") || args.includes("-v")) {
  console.log("0.1.0");
  process.exit(0);
}
var targetDir = args[0] ? path3.resolve(process.cwd(), args[0]) : process.cwd();
render(/* @__PURE__ */ jsx4(App, { rootDir: targetDir }));
