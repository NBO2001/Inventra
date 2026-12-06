import { useRef } from "react";
import {
  Box,
  Button,
  LinearProgress,
  Paper,
  TextField,
  Typography,
} from "@mui/material";
import Icon from "../../components/icon";
import ImportPreview from "./import-preview";
import type { useReceiptImport } from "../workspace/use-receipt-import";
import type { useCatalog } from "../workspace/use-catalog";
import QrCameraCapture from "./qr-camera-capture";

type Props = {
  importer: ReturnType<typeof useReceiptImport>;
  share: ReturnType<typeof useCatalog>["share"];
  setShare: ReturnType<typeof useCatalog>["setShare"];
  clearError: () => void;
};

export default function ReceiptImport({
  importer,
  share,
  setShare,
  clearError,
}: Props) {
  const uploadRef = useRef<HTMLInputElement>(null);
  const {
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
  } = importer;

  return (
    <Box component="section" className="narrow">
      <Typography
        sx={{
          color: "primary.main",
          fontSize: 10,
          fontWeight: 800,
          letterSpacing: ".18em",
          mb: 1.25,
        }}
      >
        PASSO 01 · IMPORTAR
      </Typography>
      <Typography
        component="h1"
        variant="h3"
        sx={{ fontSize: "clamp(28px,3vw,39px)", mb: 1 }}
      >
        Uma nota, muito mais clareza.
      </Typography>
      <Typography
        sx={{
          fontSize: 13,
          color: "text.secondary",
          lineHeight: 1.7,
          maxWidth: 650,
          mb: 3,
        }}
      >
        Use o link do QR code da NFC-e ou envie a página HTML salva do portal da
        SEFAZ-AM. Confira os dados antes de guardar.
      </Typography>
      <Paper
        variant="outlined"
        sx={{ p: { xs: 2, sm: 3.5 }, borderRadius: "15px" }}
      >
        <Typography component="h2" variant="h6" sx={{ fontSize: 16, mb: 2.75 }}>
          De onde vem sua nota?
        </Typography>
        <QrCameraCapture
          onDecoded={(url) => {
            setQrUrl(url);
            setFile(null);
            setPreview(null);
            clearError();
          }}
        />
        <Box
          sx={{
            display: "grid",
            gridTemplateColumns: {
              xs: "minmax(0,1fr)",
              sm: "minmax(0,1fr) auto minmax(0,1fr)",
            },
            alignItems: "center",
            gap: 2,
          }}
        >
          <TextField
            id="receipt-qr-url"
            label="Link do QR code"
            helperText="cole a URL da SEFAZ-AM"
            type="url"
            fullWidth
            value={qrUrl}
            onChange={(e) => {
              setQrUrl(e.target.value);
              setPreview(null);
            }}
            placeholder="https://sistemas.sefaz.am.gov.br/nfceweb/..."
          />
          <Typography
            sx={{
              textAlign: "center",
              fontSize: 10,
              color: "text.secondary",
              fontWeight: 800,
            }}
          >
            OU
          </Typography>
          <Box sx={{ minWidth: 0 }}>
            <Button
              variant="outlined"
              fullWidth
              onClick={() => uploadRef.current?.click()}
              aria-describedby="receipt-html-help"
              startIcon={<Icon name="receipt" size={22} />}
              sx={{
                minHeight: 56,
                borderStyle: "dashed",
                overflowWrap: "anywhere",
              }}
            >
              {file ? file.name : "Escolher página HTML"}
            </Button>
            <input
              ref={uploadRef}
              hidden
              type="file"
              accept=".html,.htm,text/html"
              onChange={(e) => {
                if (e.target.files?.[0]) {
                  setFile(e.target.files[0]);
                  setPreview(null);
                }
                e.target.value = "";
              }}
            />
            <Typography
              id="receipt-html-help"
              sx={{ fontSize: 12, color: "text.secondary", mt: 1 }}
            >
              Arquivo salvo do portal da SEFAZ-AM · até 1 MB
            </Typography>
          </Box>
        </Box>
        <TextField
          id="receipt-access-key"
          label="Chave de acesso"
          helperText="importe pela chave ou use-a para conferir a nota enviada"
          fullWidth
          value={accessKey}
          onChange={(e) => setAccessKey(e.target.value)}
          slotProps={{ htmlInput: { inputMode: "numeric", maxLength: 54 } }}
          placeholder="44 dígitos"
          sx={{ mt: 3 }}
        />
        <Typography
          sx={{ fontSize: 12, color: "text.secondary", lineHeight: 1.6, my: 2 }}
        >
          Se a consulta pela chave pedir CAPTCHA, abra a nota na SEFAZ-AM,
          salve a página HTML e envie o arquivo acima.
        </Typography>
        <Button
          variant="contained"
          disabled={busy || (!file && !qrUrl.trim() && !accessKey.trim())}
          onClick={previewImport}
          endIcon={<Icon name="arrow" size={17} />}
          sx={{ minHeight: 44 }}
        >
          {busy ? "Lendo nota..." : "Conferir nota"}
        </Button>
      </Paper>
      {busy && (
        <Box role="status" sx={{ mt: 2 }}>
          <Typography sx={{ fontSize: 13 }}>Processando nota...</Typography>
          <LinearProgress aria-label="Processando nota" />
        </Box>
      )}
      {preview && (
        <ImportPreview
          preview={preview}
          share={share}
          setShare={setShare}
          busy={busy}
          saveImport={saveImport}
        />
      )}
    </Box>
  );
}
