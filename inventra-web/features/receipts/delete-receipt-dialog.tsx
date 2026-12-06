"use client";

import { useEffect, useRef } from "react";
import {
  Alert,
  Button,
  CircularProgress,
  Dialog,
  DialogActions,
  DialogContent,
  DialogContentText,
  DialogTitle,
  Stack,
  Typography,
} from "@mui/material";
import type { Receipt } from "../../lib/models";
import { dateLabel } from "../../lib/format";

export default function DeleteReceiptDialog({
  receipt,
  deleting,
  error,
  onCancel,
  onConfirm,
}: {
  receipt: Receipt;
  deleting: boolean;
  error: string;
  onCancel: () => void;
  onConfirm: () => void;
}) {
  const paperRef = useRef<HTMLDivElement>(null);
  const cancelRef = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    if (deleting) paperRef.current?.focus();
    else cancelRef.current?.focus();
  }, [deleting]);
  return (
    <Dialog
      open
      fullWidth
      maxWidth={false}
      disableRestoreFocus
      aria-labelledby="delete-title"
      aria-describedby="delete-description"
      onClose={(_, reason) => {
        if (!deleting && reason === "escapeKeyDown") onCancel();
      }}
      slotProps={{
        paper: {
          ref: paperRef,
          tabIndex: -1,
          sx: {
            width: 480,
            maxWidth: "calc(100% - 32px)",
            m: 2,
            borderRadius: "16px",
          },
        },
        backdrop: { sx: { bgcolor: "#172d2aa6" } },
      }}
    >
      <DialogTitle
        id="delete-title"
        sx={{ fontSize: 21, overflowWrap: "anywhere", pb: 1 }}
      >
        <Typography
          component="span"
          sx={{
            display: "block",
            fontSize: 10,
            fontWeight: 800,
            letterSpacing: ".18em",
            color: "primary.main",
            mb: 1,
          }}
        >
          CONFIRMAR EXCLUSÃO
        </Typography>
        Excluir nota de {receipt.store}?
      </DialogTitle>
      <DialogContent>
        <DialogContentText
          id="delete-description"
          sx={{ fontSize: 13, lineHeight: 1.6 }}
        >
          {dateLabel(receipt.issued_at)} · Nota #{receipt.id}. A exclusão remove
          esta nota do seu histórico, sua contribuição para os gastos, seus
          itens e os preços compartilhados desta nota. Esta ação não pode ser
          desfeita.
        </DialogContentText>
        {error && (
          <Alert severity="error" sx={{ mt: 2 }}>
            {error}
          </Alert>
        )}
        <Stack
          direction="row"
          spacing={1}
          role="status"
          sx={{
            alignItems: "center",
            mt: deleting ? 2 : 0,
            fontSize: 13,
            color: "primary.main",
          }}
        >
          {deleting && (
            <>
              <CircularProgress size={16} /> <span>Excluindo nota...</span>
            </>
          )}
        </Stack>
      </DialogContent>
      <DialogActions sx={{ px: 3, pb: 3, flexWrap: "wrap", gap: 1 }}>
        <Button
          ref={cancelRef}
          autoFocus
          variant="outlined"
          disabled={deleting}
          onClick={onCancel}
        >
          Cancelar
        </Button>
        <Button
          color="error"
          variant="contained"
          disabled={deleting}
          aria-busy={deleting}
          onClick={onConfirm}
        >
          {deleting ? "Excluindo nota..." : "Confirmar exclusão"}
        </Button>
      </DialogActions>
    </Dialog>
  );
}
