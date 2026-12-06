import {
  Box,
  Button,
  FormControlLabel,
  List,
  ListItem,
  ListItemText,
  Paper,
  Stack,
  Switch,
  Typography,
} from "@mui/material";
import Icon from "../../components/icon";
import { currency, dateLabel } from "../../lib/format";
import type { Preview } from "../../lib/models";

type Props = {
  preview: Preview;
  share: boolean;
  setShare: (shared: boolean) => void;
  busy: boolean;
  saveImport: () => Promise<void>;
};

export default function ImportPreview({
  preview,
  share,
  setShare,
  busy,
  saveImport,
}: Props) {
  return (
    <Paper
      variant="outlined"
      component="section"
      aria-labelledby="import-preview-title"
      sx={{ mt: 2.5, p: { xs: 2, sm: 3.5 }, borderRadius: "15px" }}
    >
      <Stack
        direction={{ xs: "column", sm: "row" }}
        spacing={2}
        sx={{ justifyContent: "space-between", mb: 2 }}
      >
        <Box sx={{ minWidth: 0, overflowWrap: "anywhere" }}>
          <Typography
            sx={{
              color: "primary.main",
              fontSize: 10,
              fontWeight: 800,
              letterSpacing: ".18em",
              mb: 1,
            }}
          >
            PASSO 02 · CONFERIR
          </Typography>
          <Typography
            id="import-preview-title"
            component="h2"
            variant="h6"
            sx={{ fontSize: 16 }}
          >
            {preview.store}
          </Typography>
          <Typography sx={{ fontSize: 12, color: "text.secondary" }}>
            {dateLabel(preview.issued_at)} · {preview.items.length} itens
          </Typography>
        </Box>
        <Typography
          sx={{
            fontFamily: "Manrope, sans-serif",
            fontSize: 22,
            fontWeight: 800,
          }}
        >
          {currency(preview.total)}
        </Typography>
      </Stack>
      <List
        aria-label="Itens da nota"
        tabIndex={0}
        sx={{
          maxHeight: 280,
          overflow: "auto",
          borderBlock: 1,
          borderColor: "divider",
          p: 0,
        }}
      >
        {preview.items.map((item, index) => (
          <ListItem key={index} divider disableGutters sx={{ gap: 2 }}>
            <ListItemText
              primary={item.name}
              secondary={`${item.quantity} ${item.unit} × ${currency(item.unit_price)}`}
              slotProps={{
                primary: {
                  sx: {
                    fontSize: 12,
                    fontWeight: 700,
                    overflowWrap: "anywhere",
                  },
                },
                secondary: { sx: { fontSize: 12 } },
              }}
            />
            <Typography sx={{ fontSize: 12, fontWeight: 700, flexShrink: 0 }}>
              {currency(item.amount)}
            </Typography>
          </ListItem>
        ))}
      </List>
      <Stack
        direction="row"
        spacing={2}
        sx={{ justifyContent: "space-between", py: 2.25 }}
      >
        <Typography sx={{ fontSize: 12 }}>
          Tributos aproximados informados na nota
        </Typography>
        <Typography sx={{ fontSize: 12, fontWeight: 700, flexShrink: 0 }}>
          {currency(preview.approx_tax)}
        </Typography>
      </Stack>
      <Box sx={{ bgcolor: "#f5f9f5", borderRadius: "11px", p: 2, mb: 2.5 }}>
        <FormControlLabel
          labelPlacement="start"
          sx={{ m: 0, width: "100%", justifyContent: "space-between", gap: 2 }}
          control={
            <Switch
              checked={share}
              onChange={(e) => setShare(e.target.checked)}
              slotProps={{
                input: { "aria-describedby": "import-sharing-help" },
              }}
              sx={{ minWidth: 58, minHeight: 44 }}
            />
          }
          label={
            <Typography sx={{ fontSize: 12, fontWeight: 700 }}>
              Contribuir com preços para Manaus?
            </Typography>
          }
        />
        <Typography
          id="import-sharing-help"
          sx={{
            fontSize: 12,
            color: "text.secondary",
            lineHeight: 1.6,
            mt: 0.5,
          }}
        >
          Somente item, preço, mercado e data aproximada. Seus dados pessoais e
          a nota completa não serão publicados.
        </Typography>
      </Box>
      <Button
        variant="contained"
        disabled={busy}
        onClick={saveImport}
        endIcon={<Icon name="check" size={17} />}
        sx={{ minHeight: 44 }}
      >
        {busy ? "Salvando..." : "Salvar no meu histórico"}
      </Button>
    </Paper>
  );
}
