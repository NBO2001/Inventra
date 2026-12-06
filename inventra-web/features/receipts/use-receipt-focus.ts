"use client";

import { useRef } from "react";

/** Focus targets shared by receipt opening, closing and successful deletion. */
export function useReceiptFocus() {
  const mainRef = useRef<HTMLElement>(null);
  const opener = useRef<HTMLElement | null>(null);
  const pending = useRef<HTMLElement | null>(null);

  const captureOpener = () => {
    opener.current =
      document.activeElement instanceof HTMLElement
        ? document.activeElement
        : null;
  };
  // Queue during the mutation/close handler. ReceiptOverlays flushes in a
  // passive effect after the closed dialog and its focus trap are removed.
  const restoreOpener = () => {
    pending.current = opener.current;
  };
  const focusMain = () => {
    pending.current = mainRef.current;
  };
  const restoreOptions = (id: number | undefined) => {
    pending.current = document.getElementById(`receipt-options-${id}`);
  };
  const restoreAfterClose = () => {
    const target = pending.current;
    pending.current = null;
    target?.focus();
  };

  return {
    mainRef,
    captureOpener,
    restoreOpener,
    focusMain,
    restoreOptions,
    restoreAfterClose,
  };
}
