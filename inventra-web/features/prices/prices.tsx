import {
  Box,
  InputAdornment,
  List,
  ListItem,
  Paper,
  TextField,
  Typography,
} from "@mui/material";
import Icon from "../../components/icon";
import FeatureHeading from "../../components/feature-heading";
import { currency, dateLabel } from "../../lib/format";
import Empty from "../../components/empty";
import type { usePrices } from "../workspace/use-prices";
type Props = {
  prices: Pick<
    ReturnType<typeof usePrices>,
    "priceQuery" | "setPriceQuery" | "observations"
  >;
  onImport: () => void;
};

export default function CommunityPrices({ prices, onImport }: Props) {
  const { priceQuery, setPriceQuery, observations } = prices;
  return (
    <Box component="section">
      <FeatureHeading
        eyebrow="PREÇOS OBSERVADOS EM MANAUS"
        title="Compare com contexto."
      >
        Preços compartilhados por pessoas que aceitaram contribuir. Sempre
        confira a data e o tamanho da embalagem.
      </FeatureHeading>
      <TextField
        id="community-price-search"
        label="Buscar produto"
        value={priceQuery}
        onChange={(e) => setPriceQuery(e.target.value)}
        placeholder="Busque um produto, marca ou embalagem"
        fullWidth
        slotProps={{
          input: {
            startAdornment: (
              <InputAdornment position="start">
                <Icon name="tag" />
              </InputAdornment>
            ),
          },
        }}
        sx={{ maxWidth: 600, mb: 2.25 }}
      />
      <Paper
        variant="outlined"
        sx={{ p: { xs: 2, sm: 2.75 }, borderRadius: "15px" }}
      >
        <Typography component="h2" variant="h6" sx={{ fontSize: 15 }}>
          Observações recentes
        </Typography>
        <Typography
          role="status"
          sx={{ fontSize: 12, color: "text.secondary", mb: 2 }}
        >
          {observations.length} registros encontrados
        </Typography>
        {observations.length ? (
          <List aria-label="Observações recentes" disablePadding>
            {observations.map((obs, i) => (
              <ListItem
                key={i}
                disableGutters
                sx={{
                  display: "grid",
                  gridTemplateColumns: {
                    xs: "minmax(0,1fr) auto",
                    sm: "minmax(0,1.8fr) minmax(0,1.1fr) 110px 110px",
                  },
                  gap: 1.25,
                  py: 2,
                  borderTop: 1,
                  borderColor: "divider",
                  overflowWrap: "anywhere",
                }}
              >
                <Box>
                  <Typography sx={{ fontSize: 13, fontWeight: 700 }}>
                    {obs.name}
                  </Typography>
                  <Typography sx={{ fontSize: 11, color: "text.secondary" }}>
                    {obs.unit}
                  </Typography>
                </Box>
                <Typography
                  sx={{
                    fontSize: 12,
                    gridColumn: { xs: "1", sm: "auto" },
                    gridRow: { xs: 2, sm: "auto" },
                  }}
                >
                  {obs.store}
                </Typography>
                <Typography
                  sx={{
                    fontSize: 11,
                    color: "text.secondary",
                    gridColumn: { xs: "1 / -1", sm: "auto" },
                    gridRow: { xs: 3, sm: "auto" },
                  }}
                >
                  Observado em {dateLabel(obs.issued_at)}
                </Typography>
                <Box
                  sx={{
                    textAlign: "right",
                    gridColumn: { xs: 2, sm: "auto" },
                    gridRow: { xs: 1, sm: "auto" },
                  }}
                >
                  <Typography sx={{ fontSize: 10, color: "text.secondary" }}>
                    Preço unit.
                  </Typography>
                  <Typography
                    sx={{
                      fontSize: 13,
                      fontWeight: 700,
                      color: "primary.main",
                    }}
                  >
                    {currency(obs.unit_price)}
                  </Typography>
                </Box>
              </ListItem>
            ))}
          </List>
        ) : (
          <Empty
            title="Ainda não há preços compartilhados"
            text="Ao importar uma nota, você pode contribuir com preços sem publicar seus dados pessoais."
            action={onImport}
          />
        )}
      </Paper>
    </Box>
  );
}
