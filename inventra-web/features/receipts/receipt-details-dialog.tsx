"use client";

import { useRef } from "react";
import {
  Alert,
  Box,
  Button,
  Dialog,
  DialogContent,
  DialogTitle,
  IconButton,
  List,
  ListItem,
  ListItemText,
  Paper,
  Stack,
  Typography,
} from "@mui/material";
import type { ReceiptDetail } from "../../lib/models";
import { currency, dateLabel } from "../../lib/format";

type Props = {
  detail: ReceiptDetail;
  onClose: () => void;
  onSharingChange: (id: number, shared: boolean) => void;
  sharing: boolean;
  sharingError: string;
  sharingNotice: string;
  onClearSharingError: () => void;
  onClearSharingNotice: () => void;
};

export default function ReceiptDetailsDialog({
  detail,
  onClose,
  onSharingChange,
  sharing,
  sharingError,
  sharingNotice,
  onClearSharingError,
  onClearSharingNotice,
}: Props) {
  const sharingButton = useRef<HTMLButtonElement>(null);
  return (
    <Dialog
      open
      disableRestoreFocus
      fullWidth
      maxWidth={false}
      aria-labelledby="receipt-dialog-title"
      onClose={onClose}
      sx={{ "& .MuiDialog-container": { justifyContent: "flex-end" } }}
      slotProps={{
        paper: {
          sx: {
            width: 520,
            maxWidth: "100%",
            height: "100%",
            maxHeight: "100%",
            m: 0,
            borderRadius: 0,
          },
        },
        backdrop: { sx: { bgcolor: "#172d2aa6" } },
      }}
    >
      <Box sx={{ p: { xs: 3, sm: 4 }, pb: 0, position: "relative" }}>
        <IconButton
          autoFocus
          aria-label="Fechar detalhes da nota"
          onClick={onClose}
          sx={{
            position: "absolute",
            right: 20,
            top: 20,
            width: 32,
            height: 32,
            bgcolor: "#f1f5f1",
            fontSize: 20,
          }}
        >
          ×
        </IconButton>
        <Typography
          sx={{
            color: "primary.main",
            fontSize: 10,
            fontWeight: 800,
            letterSpacing: ".18em",
            mb: 1,
          }}
        >
          NOTA FISCAL
        </Typography>
        <DialogTitle
          id="receipt-dialog-title"
          sx={{ p: 0, pr: 4, fontSize: 21, overflowWrap: "anywhere" }}
        >
          {detail.receipt.store}
        </DialogTitle>
        <Typography sx={{ fontSize: 11, color: "text.secondary", mt: 1 }}>
          {dateLabel(detail.receipt.issued_at)} · Nota #{detail.receipt.id} ·{" "}
          {detail.items.length} itens
        </Typography>
      </Box>
      <DialogContent sx={{ p: { xs: 3, sm: 4 } }}>
        <Box
          sx={{
            display: "grid",
            gridTemplateColumns: "1fr 1fr",
            gap: 1.25,
            mb: 3,
          }}
        >
          {[
            ["VALOR PAGO", currency(detail.receipt.total)],
            ["TRIBUTOS APROX.", currency(detail.receipt.approx_tax)],
          ].map(([label, value]) => (
            <Paper
              key={label}
              elevation={0}
              sx={{ bgcolor: "#f4f8f4", p: 2, borderRadius: "10px" }}
            >
              <Typography
                sx={{
                  fontSize: 9,
                  color: "text.secondary",
                  fontWeight: 800,
                  letterSpacing: ".08em",
                }}
              >
                {label}
              </Typography>
              <Typography sx={{ fontSize: 17, fontWeight: 700, mt: 1 }}>
                {value}
              </Typography>
            </Paper>
          ))}
        </Box>
        <List disablePadding sx={{ borderBlock: 1, borderColor: "divider" }}>
          {detail.items.map((item, i) => (
            <ListItem
              key={i}
              disableGutters
              sx={{
                alignItems: "flex-start",
                gap: 2,
                borderBottom: 1,
                borderColor: "divider",
              }}
            >
              <ListItemText
                primary={item.name}
                secondary={`${item.quantity} ${item.unit}`}
                sx={{ m: 0 }}
                slotProps={{
                  primary: { sx: { fontSize: 11, fontWeight: 700 } },
                  secondary: { sx: { fontSize: 10, mt: 0.5 } },
                }}
              />
              <Typography
                sx={{ fontSize: 11, fontWeight: 700, whiteSpace: "nowrap" }}
              >
                {currency(item.amount)}
              </Typography>
            </ListItem>
          ))}
        </List>
        <Stack
          direction={{ xs: "column", sm: "row" }}
          spacing={1.5}
          sx={{
            mt: 2.5,
            justifyContent: "space-between",
            alignItems: { xs: "flex-start", sm: "center" },
          }}
        >
          <Box>
            <Typography sx={{ fontSize: 11, fontWeight: 700 }}>
              Preços públicos
            </Typography>
            <Typography sx={{ fontSize: 10, mt: 0.5, color: "text.secondary" }}>
              {detail.receipt.shared
                ? "Compartilhados sem seus dados pessoais"
                : "Somente no seu histórico"}
            </Typography>
          </Box>
          <Button
            ref={sharingButton}
            variant="outlined"
            disabled={sharing}
            aria-busy={sharing}
            onClick={() =>
              onSharingChange(detail.receipt.id, !detail.receipt.shared)
            }
          >
            {sharing
              ? "Atualizando preços..."
              : detail.receipt.shared
                ? "Retirar contribuição"
                : "Compartilhar preços"}
          </Button>
        </Stack>
        {sharing && (
          <Typography role="status" sx={{ mt: 2, fontSize: 12 }}>
            Atualizando preços...
          </Typography>
        )}
        {sharingError && (
          <Alert
            severity="error"
            closeText="Fechar mensagem de erro"
            onClose={() => {
              onClearSharingError();
              sharingButton.current?.focus();
            }}
            sx={{ mt: 2 }}
          >
            {sharingError}
          </Alert>
        )}
        {sharingNotice && (
          <Alert
            severity="success"
            role="status"
            closeText="Fechar mensagem de sucesso"
            onClose={() => {
              onClearSharingNotice();
              sharingButton.current?.focus();
            }}
            sx={{ mt: 2 }}
          >
            {sharingNotice}
          </Alert>
        )}
      </DialogContent>
    </Dialog>
  );
}
