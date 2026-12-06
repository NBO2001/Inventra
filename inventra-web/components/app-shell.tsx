"use client";

import type { ReactNode, RefObject } from "react";
import {
  Alert,
  Avatar,
  Backdrop,
  Box,
  CircularProgress,
  List,
  ListItemButton,
  ListItemIcon,
  ListItemText,
  Paper,
  Stack,
  Typography,
} from "@mui/material";
import Icon from "./icon";

export type Tab = "overview" | "import" | "plan" | "prices" | "settings";
const navigation: { id: Tab; label: string; icon: string }[] = [
  { id: "overview", label: "Visão geral", icon: "grid" },
  { id: "import", label: "Adicionar nota", icon: "receipt" },
  { id: "plan", label: "Próxima compra", icon: "cart" },
  { id: "prices", label: "Preços da comunidade", icon: "tag" },
  { id: "settings", label: "Configurações", icon: "settings" },
];

export default function AppShell({
  tab,
  onNavigate,
  mainRef,
  error,
  notice,
  onClearError,
  onClearNotice,
  loading,
  overlayOpen,
  children,
}: {
  tab: Tab;
  onNavigate: (tab: Tab) => void;
  mainRef: RefObject<HTMLElement | null>;
  error: string;
  notice: string;
  onClearError: () => void;
  onClearNotice: () => void;
  loading: boolean;
  overlayOpen: boolean;
  children: ReactNode;
}) {
  return (
    <Box sx={{ minHeight: "100vh", display: { xs: "block", sm: "flex" } }}>
      <Paper
        component="aside"
        square
        elevation={0}
        sx={{
          width: { xs: "100%", sm: 258 },
          flexShrink: 0,
          borderStyle: "solid",
          borderWidth: 0,
          borderRightWidth: { xs: 0, sm: 1 },
          borderBottomWidth: { xs: 1, sm: 0 },
          borderColor: "divider",
          p: { xs: "15px", sm: "28px 16px" },
          display: "flex",
          flexDirection: "column",
          position: { sm: "sticky" },
          top: 0,
          height: { sm: "100vh" },
        }}
      >
        <Stack
          direction="row"
          spacing={1.5}
          sx={{ alignItems: "center", px: 1.5, pb: { xs: 1.5, sm: 5.5 } }}
        >
          <Avatar
            variant="rounded"
            sx={{
              bgcolor: "primary.main",
              width: 38,
              height: 38,
              borderRadius: "12px",
            }}
          >
            <Icon name="cart" size={22} />
          </Avatar>
          <Box>
            <Typography
              sx={{
                fontFamily: "Manrope, sans-serif",
                fontSize: 19,
                fontWeight: 800,
                lineHeight: 1.2,
                letterSpacing: "-.055em",
              }}
            >
              Inventra
            </Typography>
            <Typography
              sx={{
                fontSize: 8,
                fontWeight: 800,
                letterSpacing: ".16em",
                color: "text.secondary",
              }}
            >
              COMPRAS COM CONTEXTO
            </Typography>
          </Box>
        </Stack>
        <Typography
          sx={{
            display: { xs: "none", sm: "block" },
            fontSize: 10,
            fontWeight: 800,
            letterSpacing: ".15em",
            color: "text.secondary",
            px: 2,
            mb: 1.5,
          }}
        >
          SEU ESPAÇO
        </Typography>
        <Box
          component="nav"
          aria-label="Navegação principal"
          sx={{ overflowX: "auto" }}
        >
          <List
            component="div"
            disablePadding
            sx={{ display: { xs: "flex", sm: "grid" }, gap: "5px" }}
          >
            {navigation.map((item) => (
              <ListItemButton
                component="button"
                key={item.id}
                selected={tab === item.id}
                aria-current={tab === item.id ? "page" : undefined}
                onClick={() => onNavigate(item.id)}
                sx={{
                  flex: "none",
                  borderRadius: "10px",
                  px: { xs: 1.25, sm: 2 },
                  py: 1.5,
                  color: "text.secondary",
                  "&.Mui-selected": {
                    color: "primary.main",
                    bgcolor: "primary.light",
                  },
                }}
              >
                <ListItemIcon sx={{ minWidth: 33, color: "inherit" }}>
                  <Icon name={item.icon} />
                </ListItemIcon>
                <ListItemText
                  primary={item.label}
                  slotProps={{
                    primary: {
                      sx: {
                        fontSize: 13,
                        fontWeight: 700,
                        whiteSpace: "nowrap",
                      },
                    },
                  }}
                  sx={{ my: 0 }}
                />
                {item.id === "import" && (
                  <Box sx={{ display: { xs: "none", sm: "flex" }, ml: 1 }}>
                    <Icon name="plus" size={15} />
                  </Box>
                )}
              </ListItemButton>
            ))}
          </List>
        </Box>
        <Box
          sx={{ display: { xs: "none", sm: "block" }, mt: "auto", px: 0.75 }}
        >
          <Paper
            variant="outlined"
            sx={{
              p: 1.5,
              bgcolor: "#f2f8f3",
              color: "primary.main",
              borderRadius: "12px",
            }}
          >
            <Stack direction="row" spacing={1.25}>
              <Icon name="shield" size={18} />
              <Box>
                <Typography sx={{ fontSize: 12, fontWeight: 700 }}>
                  Protótipo local
                </Typography>
                <Typography sx={{ fontSize: 10, color: "text.secondary" }}>
                  Suas notas ficam neste computador.
                </Typography>
              </Box>
            </Stack>
          </Paper>
          <Typography
            sx={{ fontSize: 11, p: "20px 9px 4px", color: "text.secondary" }}
          >
            ◉ &nbsp; Manaus, Amazonas
          </Typography>
        </Box>
      </Paper>
      <Box
        component="main"
        ref={mainRef}
        tabIndex={-1}
        sx={{
          flex: 1,
          minWidth: 0,
          "& > section": {
            p: { xs: "22px 18px 60px", sm: "30px", md: "34px 46px 70px" },
            maxWidth: 1500,
            mx: "auto",
          },
          "& > section.narrow": { maxWidth: 1000 },
        }}
      >
        <Paper
          component="header"
          square
          elevation={0}
          sx={{
            height: { xs: 48, sm: 76 },
            borderBottom: 1,
            borderColor: "divider",
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            px: { xs: 2.5, sm: 3.75, md: 5.75 },
          }}
        >
          <Typography
            sx={{ fontSize: 12, fontWeight: 700, color: "text.secondary" }}
          >
            Inventra{" "}
            <Box component="span" sx={{ px: 1.5, color: "divider" }}>
              /
            </Box>{" "}
            {navigation.find((item) => item.id === tab)?.label}
          </Typography>
          <Stack direction="row" spacing={2.5} sx={{ alignItems: "center" }}>
            <Typography
              sx={{
                display: { xs: "none", sm: "block" },
                fontSize: 12,
                color: "text.secondary",
              }}
            >
              {new Date().toLocaleDateString("pt-BR", {
                day: "numeric",
                month: "long",
                year: "numeric",
              })}
            </Typography>
            <Avatar
              sx={{
                width: 32,
                height: 32,
                bgcolor: "#dfeee4",
                color: "primary.main",
                fontSize: 11,
                fontWeight: 800,
              }}
            >
              IN
            </Avatar>
          </Stack>
        </Paper>
        <Stack
          sx={{
            // Page feedback is outside a modal's accessible subtree. Keep it
            // out of the way while dialog-local feedback is active.
            display: overlayOpen ? "none" : "flex",
            position: "fixed",
            zIndex: (theme) => theme.zIndex.modal + 1,
            bottom: 16,
            right: 16,
            maxWidth: "min(380px, calc(100% - 32px))",
          }}
          spacing={1}
        >
          {error && (
            <Alert
              severity="error"
              closeText="Fechar mensagem de erro"
              onClose={onClearError}
            >
              {error}
            </Alert>
          )}
          {notice && (
            <Alert
              severity="success"
              role="status"
              closeText="Fechar mensagem de sucesso"
              onClose={onClearNotice}
            >
              {notice}
            </Alert>
          )}
        </Stack>
        {children}
        <Backdrop
          className="loading"
          open={loading}
          sx={{
            zIndex: (theme) => theme.zIndex.modal + 2,
            bgcolor: "#ffffffcc",
            color: "primary.main",
          }}
        >
          <Stack spacing={2} role="status" sx={{ alignItems: "center" }}>
            <CircularProgress size={28} />
            <Typography sx={{ fontSize: 13 }}>
              Carregando suas compras...
            </Typography>
          </Stack>
        </Backdrop>
      </Box>
    </Box>
  );
}
