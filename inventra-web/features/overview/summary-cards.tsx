import { Avatar, Box, Card, Typography } from "@mui/material";
import { currency } from "../../lib/format";
import type { Dashboard } from "../../lib/models";
import Icon from "../../components/icon";

export default function SummaryCards({ dashboard }: { dashboard: Dashboard }) {
  const cards = [
    {
      label: "Gasto registrado",
      value: currency(
        dashboard.months.reduce((sum, month) => sum + Number(month.spend), 0),
      ),
      caption: `${dashboard.receipts.length} ${dashboard.receipts.length === 1 ? "nota importada" : "notas importadas"}`,
      icon: "cart",
      bg: "#e3f4e9",
      color: "#188159",
    },
    {
      label: "Tributos aproximados",
      value: currency(
        dashboard.months.reduce((sum, month) => sum + Number(month.tax), 0),
      ),
      caption: "Soma dos valores informados nas notas",
      icon: "receipt",
      bg: "#fff2de",
      color: "#cc9150",
    },
    {
      label: "Mercados visitados",
      value: new Set(dashboard.receipts.map((r) => r.store)).size,
      caption: "Em todo o seu histórico",
      icon: "tag",
      bg: "#eeeaff",
      color: "#8f7ac7",
    },
  ];
  return (
    <Box
      sx={{
        display: "grid",
        gridTemplateColumns: { xs: "1fr", sm: "repeat(3, minmax(0, 1fr))" },
        gap: { xs: 1.25, md: 2 },
      }}
    >
      {cards.map((card) => (
        <Card
          key={card.label}
          variant="outlined"
          sx={{
            p: 2.625,
            borderRadius: "15px",
            boxShadow: "0 8px 30px rgba(25,58,49,.045)",
          }}
        >
          <Avatar
            variant="rounded"
            sx={{
              width: 30,
              height: 30,
              mb: 1.5,
              bgcolor: card.bg,
              color: card.color,
            }}
          >
            <Icon name={card.icon} size={17} />
          </Avatar>
          <Typography
            sx={{ fontSize: 11, color: "text.secondary", fontWeight: 700 }}
          >
            {card.label}
          </Typography>
          <Typography
            sx={{
              fontSize: 24,
              fontWeight: 700,
              letterSpacing: "-.045em",
              my: 0.5,
            }}
          >
            {card.value}
          </Typography>
          <Typography sx={{ fontSize: 10, color: "text.secondary" }}>
            {card.caption}
          </Typography>
        </Card>
      ))}
    </Box>
  );
}
