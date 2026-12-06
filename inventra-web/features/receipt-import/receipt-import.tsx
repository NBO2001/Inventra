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
    <section className="narrow">
      <div className="eyebrow">PASSO 01 · IMPORTAR</div>
      <h1 className="page-title">Uma nota, muito mais clareza.</h1>
      <p className="lead">
        Use o link do QR code da NFC-e ou envie a página HTML salva do portal da
        SEFAZ-AM. Confira os dados antes de guardar.
      </p>
      <div className="panel form-panel">
        <h3>De onde vem sua nota?</h3>
        <QrCameraCapture
          onDecoded={(url) => {
            setQrUrl(url);
            setFile(null);
            setPreview(null);
            clearError();
          }}
        />
        <div className="form-grid">
          <label>
            Link do QR code <span>cole a URL da SEFAZ-AM</span>
            <input
              type="url"
              value={qrUrl}
              onChange={(e) => {
                setQrUrl(e.target.value);
                setPreview(null);
              }}
              placeholder="https://sistemas.sefaz.am.gov.br/nfceweb/..."
            />
          </label>
          <div className="or">OU</div>
          <label className="file-drop">
            <Icon name="receipt" size={28} />
            <strong>{file ? file.name : "Escolher página HTML"}</strong>
            <span>Arquivo salvo do portal da SEFAZ-AM · até 1 MB</span>
            <input
              type="file"
              accept=".html,.htm,text/html"
              onChange={(e) => {
                setFile(e.target.files?.[0] ?? null);
                setPreview(null);
              }}
            />
          </label>
        </div>
        <label className="key-label">
          Chave de acesso <span>opcional: confere se a nota é a correta</span>
          <input
            value={accessKey}
            onChange={(e) => setAccessKey(e.target.value)}
            inputMode="numeric"
            maxLength={54}
            placeholder="44 dígitos"
          />
        </label>
        <p className="help">
          A consulta pela chave no portal pode pedir CAPTCHA. Nesse caso, abra a
          nota na SEFAZ-AM, salve a página HTML e envie o arquivo acima.
        </p>
        <button
          className="button primary"
          disabled={busy || (!file && !qrUrl.trim())}
          onClick={previewImport}
        >
          {busy ? "Lendo nota..." : "Conferir nota"}
          <Icon name="arrow" size={17} />
        </button>
      </div>
      {preview && (
        <ImportPreview
          preview={preview}
          share={share}
          setShare={setShare}
          busy={busy}
          saveImport={saveImport}
        />
      )}
    </section>
  );
}
