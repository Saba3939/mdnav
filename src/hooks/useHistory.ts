import { useState, useCallback, useRef } from "react";

/** ファイル閲覧履歴の管理（戻る・進む） */
export function useHistory(initial: string | null) {
  const [history, setHistory] = useState<string[]>(initial ? [initial] : []);
  // 空のとき -1、ファイルが入ったら 0 から始まる
  const [index, setIndex] = useState(initial ? 0 : -1);
  const indexRef = useRef(index);
  indexRef.current = index;

  const current = index >= 0 ? (history[index] ?? null) : null;

  const push = useCallback((filePath: string) => {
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
