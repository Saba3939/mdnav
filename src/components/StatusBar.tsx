import React from "react";
import { Box, Text } from "ink";

type Props = {
  filePath: string | null;
  canBack: boolean;
  canForward: boolean;
  activePane: "tree" | "viewer";
};

export function StatusBar({ filePath, canBack, canForward, activePane }: Props) {
  const fileName = filePath ? filePath.split("/").pop() : "";

  return (
    <Box
      borderStyle="single"
      borderColor="gray"
      paddingX={1}
      justifyContent="space-between"
    >
      <Text dimColor>
        {activePane === "tree" ? "[tree]" : "[viewer]"}
        {fileName ? `  ${fileName}` : ""}
      </Text>
      <Text dimColor>
        {activePane === "tree"
          ? "j/k 移動  Enter 開く"
          : "j/k↑↓  d/u 半ページ  h/l←→ 横移動  f リンク"}
        {"  Tab 切替"}
        {canBack ? "  [ 戻る" : ""}
        {canForward ? "  ] 進む" : ""}
        {"  q 終了"}
      </Text>
    </Box>
  );
}
