"use client";

import { useState } from "react";
import { inventraApi } from "../../lib/api";
import type { Preview } from "../../lib/models";

type ImportOptions = {
  share: boolean;
  refresh: () => Promise<void>;
  openReceipt: (id: number) => Promise<void>;
  onSaved: () => void;
  setError: (message: string) => void;
  setNotice: (message: string) => void;
};

export function useReceiptImport({ share, refresh, openReceipt, onSaved, setError, setNotice }: ImportOptions) {
  const [file, setFile] = useState<File | null>(null);
  const [qrUrl, setQrUrl] = useState("");
  const [accessKey, setAccessKey] = useState("");
  const [preview, setPreview] = useState<Preview | null>(null);
  const [busy, setBusy] = useState(false);
  const sourceData = () => {
    const form = new FormData();
    if (file) form.append("receipt_html", file);
    if (qrUrl.trim()) form.append("qr_url", qrUrl.trim());
    if (accessKey.trim()) form.append("access_key", accessKey.trim());
    return form;
  };

  const previewImport = async () => {
    setBusy(true); setError(""); setPreview(null);
    try {
      const data = await inventraApi.preview(sourceData());
      setPreview(data.receipt);
    } catch (e) {
      console.warn("Receipt preview failed", { source: file ? "html" : "qr_url", error: e });
      setError((e as Error).message);
    }
    finally { setBusy(false); }
  };

  const saveImport = async () => {
    setBusy(true); setError("");
    try {
      const form = sourceData(); form.append("share", share ? "yes" : "no");
      const data = await inventraApi.importReceipt(form);
      await refresh();
      setPreview(null); setFile(null); setQrUrl(""); setAccessKey("");
      setNotice("Nota adicionada ao seu histórico.");
      onSaved();
      await openReceipt(data.id);
    } catch (e) { setError((e as Error).message); }
    finally { setBusy(false); }
  };

  return {
    file,
    setFile,
    qrUrl,
    setQrUrl,
    accessKey,
    setAccessKey,
    preview,
    setPreview,
    busy,
    previewImport,
    saveImport,
  };
}
