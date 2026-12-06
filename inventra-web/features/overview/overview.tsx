"use client";
import { Box, Button, Card, Typography } from "@mui/material";
import DashboardPanel from "../../components/dashboard-panel";
import { currency, monthLabel } from "../../lib/format";
import type { Dashboard, Receipt } from "../../lib/models";
import Icon from "../../components/icon";
import Empty from "../../components/empty";
import ReceiptList from "../receipts/receipt-list";
import SummaryCards from "./summary-cards";
import MonthlySpending from "./monthly-spending";

type Props = {
  dashboard: Dashboard;
  onImport: () => void;
  onOpenReceipt: (id: number) => void;
  onDeleteReceipt: (receipt: Receipt) => void;
};

export default function Overview({
  dashboard,
  onImport,
  onOpenReceipt,
  onDeleteReceipt,
}: Props) {
  return (
    <Box component="section">
      <Card
        elevation={0}
        sx={{
          minHeight: 266,
          background: "linear-gradient(115deg,#0b473c,#177657)",
          borderRadius: "20px",
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          overflow: "hidden",
          color: "#fff",
          p: { xs: "27px", sm: "40px 48px" },
          position: "relative",
        }}
      >
        <Box sx={{ position: "relative", zIndex: 2 }}>
          <Typography
            sx={{
              color: "#9cdbbb",
              fontSize: 10,
              fontWeight: 800,
              letterSpacing: ".18em",
              mb: 1.25,
            }}
          >
            SEU DINHEIRO, MAIS CLARO
          </Typography>
          <Typography
            component="h1"
            variant="h1"
            sx={{
              fontSize: "clamp(28px,3.2vw,43px)",
              lineHeight: 1.17,
              mb: 1.5,
            }}
          >
            Entenda suas compras.
            <br />
            <Box component="span" sx={{ color: "#a8e3ba" }}>
              Planeje a próxima.
            </Box>
          </Typography>
          <Typography
            sx={{
              fontSize: 12,
              lineHeight: 1.65,
              maxWidth: 470,
              color: "#cee3d7",
              mb: 2.75,
            }}
          >
            Cada nota vira uma visão melhor dos seus gastos e uma decisão mais
            inteligente para a próxima ida ao mercado.
          </Typography>
          <Button
            variant="contained"
            onClick={onImport}
            sx={{
              bgcolor: "#fff",
              color: "primary.dark",
              "&:hover": { bgcolor: "#e2f4eb" },
            }}
            endIcon={<Icon name="arrow" size={17} />}
          >
            Adicionar uma nota
          </Button>
        </Box>
        <div className="hero-art">
          <div className="art-circle one" />
          <div className="art-circle two" />
          <div className="hero-card">
            <span>GASTOS DO MÊS</span>
            <strong>{currency(dashboard.months[0]?.spend ?? 0)}</strong>
            <small>
              em{" "}
              {dashboard.months[0]
                ? monthLabel(dashboard.months[0].month)
                : "suas compras"}
            </small>
            <div className="hero-bars">
              <i />
              <i />
              <i />
              <i />
              <i />
              <i />
              <i />
            </div>
          </div>
        </div>
      </Card>
      <Box
        sx={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "end",
          mt: 3.75,
          mb: 2.125,
        }}
      >
        <div>
          <div className="eyebrow">VISÃO GERAL</div>
          <Typography
            component="h2"
            variant="h5"
            sx={{ fontSize: 20, letterSpacing: "-.04em" }}
          >
            Seu resumo
          </Typography>
        </div>
        <Typography
          sx={{
            display: { xs: "none", sm: "block" },
            fontSize: 11,
            color: "text.secondary",
          }}
        >
          Todas as notas, todos os mercados
        </Typography>
      </Box>
      <SummaryCards dashboard={dashboard} />
      <Box
        sx={{
          display: "grid",
          gridTemplateColumns: {
            xs: "minmax(0, 1fr)",
            md: "minmax(0,1.45fr) minmax(290px,1fr)",
          },
          gap: 2.25,
          mt: 2.25,
        }}
      >
        <MonthlySpending months={dashboard.months} onImport={onImport} />
        <DashboardPanel title="Suas notas" subtitle="Seu histórico de compras">
          {dashboard.receipts.length ? (
            <ReceiptList
              receipts={dashboard.receipts}
              onOpen={onOpenReceipt}
              onDelete={onDeleteReceipt}
            />
          ) : (
            <Empty
              title="Tudo começa com uma nota"
              text="Importe uma NFC-e para ver os detalhes aqui."
              action={onImport}
            />
          )}
        </DashboardPanel>
      </Box>
    </Box>
  );
}
