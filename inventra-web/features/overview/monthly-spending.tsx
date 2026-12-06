import { Box, List, ListItem, ListItemText, Typography } from "@mui/material";
import type { Month } from "../../lib/models";
import { currency, monthLabel } from "../../lib/format";
import Empty from "../../components/empty";
import DashboardPanel from "../../components/dashboard-panel";

export default function MonthlySpending({
  months,
  onImport,
}: {
  months: Month[];
  onImport: () => void;
}) {
  return (
    <DashboardPanel
      title="Evolução mensal"
      subtitle="Gasto e tributos aproximados, somando todos os mercados"
    >
      {months.length ? (
        <List disablePadding>
          {months.map((month) => (
            <ListItem
              key={month.month}
              disableGutters
              sx={{ gap: 2, borderTop: 1, borderColor: "divider", py: 1.75 }}
            >
              <ListItemText
                primary={monthLabel(month.month)}
                secondary={`${month.count} ${month.count === 1 ? "nota" : "notas"} · tributos em ${month.tax_count}/${month.count}`}
                sx={{ m: 0 }}
                slotProps={{
                  primary: { sx: { fontSize: 12, fontWeight: 700 } },
                  secondary: { sx: { fontSize: 10, mt: 0.5 } },
                }}
              />
              <Box sx={{ textAlign: "right" }}>
                <Typography sx={{ fontSize: 13, fontWeight: 700 }}>
                  {currency(month.spend)}
                </Typography>
                <Typography
                  sx={{ fontSize: 10, color: "text.secondary", mt: 0.5 }}
                >
                  {currency(month.tax)} em tributos aprox.
                </Typography>
              </Box>
            </ListItem>
          ))}
        </List>
      ) : (
        <Empty
          title="Ainda não há compras"
          text="Adicione sua primeira nota para acompanhar seus gastos mês a mês."
          action={onImport}
        />
      )}
    </DashboardPanel>
  );
}
