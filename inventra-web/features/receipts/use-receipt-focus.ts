"use client";

import { useRef } from "react";

/** Focus targets shared by receipt opening, closing and successful deletion. */
export function useReceiptFocus() {
  const mainRef = useRef<HTMLElement>(null);
  const opener = useRef<HTMLElement | null>(null);

  const captureOpener = () => {
    opener.current =
      document.activeElement instanceof HTMLElement
        ? document.activeElement
        : null;
  };
  const restoreOpener = () =>
    requestAnimationFrame(() => opener.current?.focus());
  const focusMain = () => requestAnimationFrame(() => mainRef.current?.focus());

  return { mainRef, captureOpener, restoreOpener, focusMain };
}
