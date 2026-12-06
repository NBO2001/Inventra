import {
  Alert,
  Box,
  Button,
  Checkbox,
  Chip,
  FormControlLabel,
  LinearProgress,
  Paper,
  Stack,
  TextField,
  ToggleButton,
  ToggleButtonGroup,
  Typography,
} from "@mui/material";
import PlanResults from "./plan-results";
import Icon from "../../components/icon";
import FeatureHeading from "../../components/feature-heading";
import DashboardPanel from "../../components/dashboard-panel";
import { dateLabel } from "../../lib/format";
import Empty from "../../components/empty";
import type { useCatalog } from "../workspace/use-catalog";
import type { usePlanning } from "../workspace/use-planning";
type Props = {
  catalog: Pick<
    ReturnType<typeof useCatalog>,
    | "products"
    | "groupByCode"
    | "suggestions"
    | "changeGrouping"
    | "dismissSuggestion"
  >;
  availableStoreCount: number;
  planningState: ReturnType<typeof usePlanning>;
  busy: boolean;
  onImport: () => void;
};

export default function ShoppingPlan({
  catalog,
  availableStoreCount,
  planningState,
  busy,
  onImport,
}: Props) {
  const {
    products,
    groupByCode,
    suggestions,
    changeGrouping,
    dismissSuggestion,
  } = catalog;
  const {
    selectedProducts,
    setSelectedProducts,
    quantities,
    setQuantities,
    maxStores,
    setMaxStores,
    plan,
    setPlan,
    planAttempted,
    setPlanAttempted,
    planning,
    runPlan,
  } = planningState;
  return (
    <Box component="section">
      <FeatureHeading
        eyebrow="SUA PRÓXIMA IDA AO MERCADO"
        title="Monte a lista. Compare o caminho."
      >
        Escolha seus itens e quantos supermercados você aceita visitar. Os
        preços são observações de compras anteriores, sujeitos a mudança.
      </FeatureHeading>
      <FormControlLabel
        control={
          <Checkbox
            checked={groupByCode}
            onChange={(e) => changeGrouping(e.target.checked)}
          />
        }
        label="Agrupar itens pelo código da nota"
        sx={{ mb: 2, "& .MuiFormControlLabel-label": { fontSize: 13 } }}
      />
      {suggestions.length > 0 && (
        <Box sx={{ mb: 2.5 }}>
          <Typography
            component="h2"
            sx={{ color: "primary.main", fontSize: 11, fontWeight: 800, mb: 1 }}
          >
            PODE ESTAR ACABANDO
          </Typography>
          <Stack spacing={1}>
            {suggestions.map((item) => (
              <Paper
                variant="outlined"
                key={item.product_key}
                sx={{ p: 1.5, borderRadius: "10px" }}
              >
                <Stack
                  direction={{ xs: "column", sm: "row" }}
                  spacing={1.5}
                  sx={{ alignItems: { sm: "center" } }}
                >
                  <Box sx={{ flex: 1, minWidth: 0, overflowWrap: "anywhere" }}>
                    <Typography sx={{ fontSize: 13, fontWeight: 700 }}>
                      {item.name}
                    </Typography>
                    <Typography sx={{ fontSize: 11, color: "text.secondary" }}>
                      Última compra: {dateLabel(item.last_bought)} · intervalo
                      típico: {item.typical_days} dias
                    </Typography>
                  </Box>
                  <Stack direction="row" spacing={1} sx={{ flexWrap: "wrap" }}>
                    <Button
                      variant="outlined"
                      onClick={() => {
                        setSelectedProducts((current) =>
                          current.includes(item.product_key)
                            ? current
                            : [...current, item.product_key],
                        );
                        setPlan(null);
                      }}
                      sx={{ minHeight: 44 }}
                    >
                      Adicionar à lista
                    </Button>
                    <Button
                      onClick={() => dismissSuggestion(item.product_key)}
                      sx={{ minHeight: 44 }}
                    >
                      Dispensar
                    </Button>
                  </Stack>
                </Stack>
              </Paper>
            ))}
          </Stack>
        </Box>
      )}
      <Box
        sx={{
          display: "grid",
          gridTemplateColumns: {
            xs: "minmax(0,1fr)",
            md: "minmax(0,1.5fr) minmax(285px,.8fr)",
          },
          gap: 2.25,
          alignItems: "start",
        }}
      >
        <DashboardPanel
          title="Itens da sua lista"
          subtitle="Baseados nas suas notas importadas"
        >
          <Chip
            label={`${selectedProducts.length} selecionados`}
            size="small"
            sx={{ bgcolor: "primary.light", color: "primary.dark", mb: 2 }}
          />
          {products.length ? (
            <Box sx={{ maxHeight: 510, overflowY: "auto" }}>
              {products.map((product) => (
                <Box
                  key={product.product_key}
                  sx={{
                    display: "flex",
                    alignItems: "center",
                    gap: 1,
                    py: 1.5,
                    borderTop: 1,
                    borderColor: "divider",
                  }}
                >
                  <FormControlLabel
                    sx={{
                      flex: 1,
                      minWidth: 0,
                      mr: 0,
                      "& .MuiFormControlLabel-label": {
                        minWidth: 0,
                        overflowWrap: "anywhere",
                      },
                    }}
                    control={
                      <Checkbox
                        checked={selectedProducts.includes(product.product_key)}
                        onChange={(e) => {
                          setSelectedProducts((current) =>
                            e.target.checked
                              ? [...current, product.product_key]
                              : current.filter(
                                  (key) => key !== product.product_key,
                                ),
                          );
                          setPlan(null);
                          setPlanAttempted(false);
                        }}
                      />
                    }
                    label={
                      <>
                        <Typography
                          component="span"
                          sx={{
                            display: "block",
                            fontSize: 12,
                            fontWeight: 700,
                          }}
                        >
                          {product.name}
                        </Typography>
                        <Typography
                          component="span"
                          sx={{
                            display: "block",
                            fontSize: 10,
                            color: "text.secondary",
                          }}
                        >
                          Última compra: {dateLabel(product.last_seen)}
                        </Typography>
                      </>
                    }
                  />
                  <TextField
                    size="small"
                    label="Qtd."
                    type="number"
                    value={quantities[product.product_key] ?? product.quantity}
                    slotProps={{
                      htmlInput: {
                        min: "0.001",
                        step: "0.001",
                        "aria-label": `Quantidade de ${product.name}`,
                      },
                    }}
                    onChange={(e) =>
                      setQuantities((current) => ({
                        ...current,
                        [product.product_key]: e.target.value,
                      }))
                    }
                    sx={{
                      width: 88,
                      flexShrink: 0,
                      "& input": { minHeight: 24, fontSize: 12 },
                    }}
                  />
                </Box>
              ))}
            </Box>
          ) : (
            <Empty
              title="Sua lista está vazia"
              text="Importe uma nota para escolher itens da próxima compra."
              action={onImport}
            />
          )}
        </DashboardPanel>
        <Stack spacing={2} sx={{ minWidth: 0 }}>
          <DashboardPanel
            title="Quantos mercados?"
            subtitle="O limite é seu. Usaremos menos se não houver economia estimada."
          >
            <ToggleButtonGroup
              className="store-selector"
              exclusive
              value={maxStores}
              aria-label="Limite de supermercados"
              onChange={(_, n: number | null) => {
                if (n !== null) {
                  setMaxStores(n);
                  setPlan(null);
                  setPlanAttempted(false);
                }
              }}
              sx={{
                display: "flex",
                flexWrap: "wrap",
                gap: 1,
                mb: 2,
                "& .MuiToggleButtonGroup-grouped": {
                  border: 1,
                  borderColor: "divider",
                  borderRadius: "8px !important",
                  m: "0 !important",
                  minWidth: 44,
                  minHeight: 44,
                },
                "& .MuiToggleButton-root.Mui-selected": {
                  bgcolor: "primary.light",
                  color: "primary.dark",
                },
              }}
            >
              {Array.from(
                { length: Math.max(1, Math.min(20, availableStoreCount)) },
                (_, i) => i + 1,
              ).map((n) => (
                <ToggleButton key={n} value={n}>
                  {n}
                </ToggleButton>
              ))}
            </ToggleButtonGroup>
            <Button
              variant="contained"
              fullWidth
              disabled={busy || planning || selectedProducts.length === 0}
              onClick={runPlan}
              endIcon={<Icon name="arrow" size={17} />}
              sx={{ minHeight: 44 }}
            >
              {busy || planning ? "Comparando..." : "Comparar opções"}
            </Button>
            {planning && (
              <Box role="status" sx={{ mt: 1.5 }}>
                <Typography sx={{ fontSize: 12 }}>
                  Comparando preços...
                </Typography>
                <LinearProgress aria-label="Comparando preços" />
              </Box>
            )}
          </DashboardPanel>
          {plan ? (
            <PlanResults plan={plan} />
          ) : (
            <Alert
              className="tip"
              severity="info"
              icon={<Icon name="spark" />}
              sx={{ bgcolor: "primary.light", color: "primary.dark" }}
            >
              {planAttempted
                ? "Ainda não há preços compartilhados dos últimos 30 dias para esses itens. Experimente outra lista ou aguarde novas contribuições."
                : "Compartilhar preços das notas ajuda a melhorar as comparações para todos."}
            </Alert>
          )}
        </Stack>
      </Box>
    </Box>
  );
}
