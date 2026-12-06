"use client";

import { useRef, useState } from "react";
import { Alert, Box, Button, LinearProgress, Typography } from "@mui/material";
import { inventraApi } from "../../lib/api";

type Props = {
  onDecoded: (url: string) => void;
};

export default function QrCameraCapture({ onDecoded }: Props) {
  const cameraRef = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [debugId, setDebugId] = useState("");

  const handleImage = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const input = event.currentTarget;
    const file = input.files?.[0];
    if (!file) return;
    setBusy(true);
    setError("");
    setDebugId("");
    try {
      const form = new FormData();
      form.append("image", file);
      const { ok, status, result } = await inventraApi.decodeQr(form);
      if (!ok || !result.url) {
        setDebugId(result.id ?? "");
        console.warn("QR decode failed", {
          reason: result.reason,
          id: result.id,
          status,
        });
        throw new Error(result.error || "Não foi possível ler o QR code.");
      }
      onDecoded(result.url);
    } catch (cause) {
      setError(
        cause instanceof Error
          ? cause.message
          : "Não foi possível ler o QR code.",
      );
    } finally {
      input.value = "";
      setBusy(false);
    }
  };

  return (
    <Box sx={{ mb: 2.5 }}>
      <Button
        variant="contained"
        fullWidth
        disabled={busy}
        onClick={() => cameraRef.current?.click()}
        aria-describedby="camera-help"
        sx={{ minHeight: 54 }}
      >
        {busy ? "Lendo QR code..." : "Escanear QR com a câmera"}
      </Button>
      <input
        ref={cameraRef}
        hidden
        type="file"
        accept="image/*"
        capture="environment"
        onChange={handleImage}
        disabled={busy}
      />
      {busy && (
        <Box role="status" sx={{ mt: 1 }}>
          <Typography sx={{ fontSize: 12 }}>Lendo QR code...</Typography>
          <LinearProgress aria-label="Lendo QR code" />
        </Box>
      )}
      <Typography
        id="camera-help"
        sx={{ mt: 1, fontSize: 12, color: "text.secondary", lineHeight: 1.6 }}
      >
        Fotografe o QR code de perto. A foto é enviada à API local para leitura.
        Fotos com falha são salvas para diagnóstico.
      </Typography>
      {error && (
        <Alert severity="error" sx={{ mt: 1 }}>
          {error}
          {debugId && (
            <Typography sx={{ fontSize: 12, mt: 0.5 }}>
              Imagem de diagnóstico salva: {debugId}
            </Typography>
          )}
        </Alert>
      )}
    </Box>
  );
}
