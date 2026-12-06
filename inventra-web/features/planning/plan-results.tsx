import { Alert, Box, Divider, Paper, Stack, Typography } from "@mui/material";
import { currency, dateLabel } from "../../lib/format";
import type { Plan } from "../../lib/models";

export default function PlanResults({ plan }: { plan: NonNullable<Plan> }) {
  return (
    <Paper
      className="result"
      variant="outlined"
      component="section"
      aria-label="Melhor estimativa disponível"
      sx={{ p: 2.75, borderRadius: "15px", overflowWrap: "anywhere" }}
    >
      <Typography
        sx={{
          color: "primary.main",
          fontSize: 10,
          fontWeight: 800,
          letterSpacing: ".18em",
          mb: 1,
        }}
      >
        MELHOR ESTIMATIVA DISPONÍVEL
      </Typography>
      <Typography
        component="h2"
        variant="h5"
        sx={{ color: "primary.main", mb: 1 }}
      >
        {currency(plan.total)}
      </Typography>
      {plan.single_store_total && Object.keys(plan.stores).length > 1 && (
        <Typography sx={{ fontSize: 12, mb: 1.5 }}>
          Um mercado: {currency(plan.single_store_total)} · economia estimada:{" "}
          {currency(Number(plan.single_store_total) - Number(plan.total))}
        </Typography>
      )}
      <Typography sx={{ fontSize: 12, color: "text.secondary", mb: 1.5 }}>
        {plan.coverage}/{plan.count} itens com preço observado ·{" "}
        {Object.keys(plan.stores).length}{" "}
        {Object.keys(plan.stores).length === 1 ? "mercado" : "mercados"}
      </Typography>
      {Object.entries(plan.stores).map(([store, items]) => (
        <Box key={store} sx={{ borderTop: 1, borderColor: "divider", py: 1.5 }}>
          <Typography component="h3" sx={{ fontSize: 13, fontWeight: 700 }}>
            {store}
          </Typography>
          <Stack spacing={1} divider={<Divider />} sx={{ mt: 1 }}>
            {items.map((item, i) => (
              <Box
                key={i}
                sx={{
                  display: "flex",
                  justifyContent: "space-between",
                  gap: 1,
                }}
              >
                <Typography sx={{ fontSize: 12 }}>
                  {item.name}{" "}
                  <Typography
                    component="span"
                    sx={{ fontSize: 11, color: "text.secondary" }}
                  >
                    · {dateLabel(item.observed_at)}
                  </Typography>
                </Typography>
                <Typography
                  sx={{ fontSize: 12, fontWeight: 700, flexShrink: 0 }}
                >
                  {currency(item.amount)}
                </Typography>
              </Box>
            ))}
          </Stack>
        </Box>
      ))}
      {plan.missing.length > 0 && (
        <Alert severity="warning">
          <strong>Sem preço comparável</strong>
          <Typography sx={{ fontSize: 12 }}>
            {plan.missing.join(", ")}
          </Typography>
        </Alert>
      )}
      <Typography
        sx={{ mt: 1.5, fontSize: 11, color: "text.secondary", lineHeight: 1.6 }}
      >
        Estimativa parcial; não inclui deslocamento nem garante preço ou estoque
        atual.
      </Typography>
    </Paper>
  );
}
