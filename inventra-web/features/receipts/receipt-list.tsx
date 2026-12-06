"use client";

import { useRef, useState } from "react";
import {
  Avatar,
  Box,
  IconButton,
  List,
  ListItem,
  ListItemButton,
  ListItemIcon,
  ListItemText,
  Menu,
  MenuItem,
  Typography,
} from "@mui/material";
import type { Receipt } from "../../lib/models";
import { currency, dateLabel } from "../../lib/format";
import Icon from "../../components/icon";

type Props = {
  receipts: Receipt[];
  onOpen: (id: number) => void;
  onDelete: (receipt: Receipt) => void;
};

export default function ReceiptList({ receipts, onOpen, onDelete }: Props) {
  const [anchor, setAnchor] = useState<HTMLElement | null>(null);
  const [target, setTarget] = useState<Receipt | null>(null);
  // Let the menu finish closing before mounting the dialog: its restore-focus
  // cleanup must not steal focus back from the dialog's Cancel button.
  const pendingConfirmation = useRef<Receipt | null>(null);
  return (
    <Box
      role="region"
      aria-label="Todas as notas importadas"
      tabIndex={0}
      sx={{
        maxHeight: 520,
        overflow: "auto",
        scrollbarGutter: "stable",
        "& :focus-visible, &:focus-visible": {
          outline: "3px solid",
          outlineColor: "primary.main",
          outlineOffset: -3,
        },
      }}
    >
      <List disablePadding>
        {receipts.map((receipt) => (
          <ListItem
            key={receipt.id}
            disablePadding
            sx={{ gap: 1, borderTop: 1, borderColor: "divider" }}
          >
            <ListItemButton
              component="button"
              className="receipt-row"
              onClick={() => onOpen(receipt.id)}
              sx={{ minWidth: 0, gap: 1.25, px: 0, py: 1.75 }}
            >
              <Avatar
                variant="rounded"
                sx={{
                  width: 33,
                  height: 33,
                  bgcolor: "#f2f7f2",
                  color: "#589372",
                  flexShrink: 0,
                }}
              >
                <Icon name="receipt" />
              </Avatar>
              <ListItemText
                sx={{ minWidth: 0, m: 0 }}
                primary={receipt.store}
                secondary={`${dateLabel(receipt.issued_at)} · Nota #${receipt.id} · ${receipt.item_count} itens`}
                slotProps={{
                  primary: {
                    sx: {
                      fontSize: 12,
                      fontWeight: 700,
                      overflowWrap: "anywhere",
                    },
                  },
                  secondary: { sx: { fontSize: 10, mt: 0.5 } },
                }}
              />
              <Typography sx={{ fontSize: 12, fontWeight: 700, flexShrink: 0 }}>
                {currency(receipt.total)}
              </Typography>
            </ListItemButton>
            <IconButton
              id={`receipt-options-${receipt.id}`}
              size="small"
              aria-label={`Mais opções da nota #${receipt.id} de ${receipt.store}`}
              aria-haspopup="menu"
              aria-expanded={anchor?.id === `receipt-options-${receipt.id}`}
              aria-controls={
                anchor?.id === `receipt-options-${receipt.id}`
                  ? "receipt-actions"
                  : undefined
              }
              onClick={(event) => {
                setTarget(receipt);
                setAnchor(event.currentTarget);
              }}
              sx={{
                width: 32,
                height: 32,
                color: "text.secondary",
                "&:hover, &[aria-expanded=true]": {
                  bgcolor: "#edf2ef",
                  color: "text.primary",
                },
                "@media(pointer:coarse)": { width: 44, height: 44 },
              }}
            >
              <Icon name="more" size={16} />
            </IconButton>
          </ListItem>
        ))}
      </List>
      <Menu
        anchorEl={anchor}
        open={Boolean(anchor)}
        onClose={() => setAnchor(null)}
        anchorOrigin={{ vertical: "bottom", horizontal: "right" }}
        transformOrigin={{ vertical: "top", horizontal: "right" }}
        slotProps={{
          list: {
            id: "receipt-actions",
            "aria-labelledby": anchor?.id,
            dense: true,
            sx: { p: 0.5 },
          },
          paper: {
            sx: {
              width: 176,
              bgcolor: "#f8faf9",
              border: "1px solid #e2e7e4",
              borderRadius: "8px",
              boxShadow: "0 4px 14px #1c313022",
            },
          },
          transition: {
            onExited: () => {
              const receipt = pendingConfirmation.current;
              pendingConfirmation.current = null;
              if (receipt) onDelete(receipt);
            },
          },
        }}
      >
        <MenuItem
          onClick={() => {
            pendingConfirmation.current = target;
            setAnchor(null);
          }}
          sx={{
            minHeight: 32,
            px: 1.25,
            borderRadius: "4px",
            fontSize: 12,
            "@media(pointer:coarse)": { minHeight: 44 },
          }}
        >
          <ListItemIcon sx={{ minWidth: "25px !important", color: "inherit" }}>
            <Icon name="trash" size={15} />
          </ListItemIcon>
          Excluir nota
        </MenuItem>
      </Menu>
    </Box>
  );
}
