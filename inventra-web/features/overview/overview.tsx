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
        <Box
          aria-hidden="true"
          sx={{
            width: { sm: 230, md: 390 },
            display: { xs: "none", sm: "block" },
            alignSelf: "stretch",
            position: "relative",
            flex: "none",
          }}
        >
          {[false, true].map((outer) => (
            <Box
              key={String(outer)}
              sx={{
                border: "1px solid rgba(255,255,255,.15)",
                borderRadius: "50%",
                position: "absolute",
                width: outer ? 490 : 360,
                height: outer ? 490 : 360,
                top: outer ? -140 : -80,
                left: outer ? -20 : 40,
              }}
            />
          ))}
          <Box
            sx={{
              position: "absolute",
              top: 25,
              right: { sm: 0, md: 25 },
              width: 225,
              height: 170,
              bgcolor: "rgba(255,255,255,.96)",
              borderRadius: "15px",
              boxShadow: "0 22px 45px #073f3755",
              color: "text.primary",
              p: "22px",
              transform: "rotate(5deg)",
            }}
          >
            <Typography
              sx={{
                color: "#92a39a",
                fontSize: 9,
                letterSpacing: ".1em",
                fontWeight: 800,
                mb: "13px",
              }}
            >
              GASTOS DO MÊS
            </Typography>
            <Typography
              sx={{ fontSize: 24, letterSpacing: "-.05em", fontWeight: 700 }}
            >
              {currency(dashboard.months[0]?.spend ?? 0)}
            </Typography>
            <Typography sx={{ fontSize: 10, color: "#789087", mt: "3px" }}>
              em{" "}
              {dashboard.months[0]
                ? monthLabel(dashboard.months[0].month)
                : "suas compras"}
            </Typography>
            <Box
              sx={{
                height: 45,
                display: "flex",
                alignItems: "flex-end",
                gap: 1,
                mt: 1.5,
              }}
            >
              {[40, 65, 48, 80, 57, 95, 70].map((height, index) => (
                <Box
                  key={index}
                  sx={{
                    width: 14,
                    bgcolor: index >= 5 ? "#59b982" : "#d9efe1",
                    borderRadius: "3px 3px 0 0",
                    height: `${height}%`,
                  }}
                />
              ))}
            </Box>
          </Box>
        </Box>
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
          <Typography
            sx={{
              color: "#4b9d7a",
              fontSize: 10,
              fontWeight: 800,
              letterSpacing: ".18em",
              mb: 1.25,
            }}
          >
            VISÃO GERAL
          </Typography>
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
