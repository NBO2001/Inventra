"use client";

import type { ReactNode } from "react";
import NextLink from "next/link";
import {
  Box,
  Button,
  Link,
  List,
  ListItem,
  ListItemButton,
  Paper,
  TextField,
  Typography,
} from "@mui/material";
import type { PublicProduct, PublicProductDetail } from "../../lib/models";
import { currency, dateLabel } from "../../lib/format";

function PublicPriceShell({ children }: { children: ReactNode }) {
  return (
    <Box
      sx={{
        minHeight: "100vh",
        bgcolor: "background.default",
        // Native selectors work in server HTML, before hydration or without JS.
        "& .MuiButtonBase-root:focus-visible, & .MuiButtonBase-root.Mui-focusVisible":
          {
            outline: "3px solid",
            outlineColor: "primary.dark",
            outlineOffset: -3,
            boxShadow: "inset 0 0 0 5px #fff",
          },
        "& .MuiOutlinedInput-root:has(input:focus-visible) .MuiOutlinedInput-notchedOutline":
          {
            borderColor: "primary.dark",
            borderWidth: 3,
          },
      }}
    >
      <Box
        component="header"
        sx={{
          bgcolor: "background.paper",
          borderBottom: 1,
          borderColor: "divider",
        }}
      >
        <Box
          sx={{
            maxWidth: 1000,
            mx: "auto",
            px: { xs: 2.25, sm: 3.125 },
            minHeight: 75,
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            gap: 2,
          }}
        >
          <Link
            component={NextLink}
            href="/"
            underline="none"
            sx={{
              fontFamily: "h1.fontFamily",
              fontSize: 19,
              fontWeight: 800,
              flexShrink: 0,
              "&:focus-visible": { outline: "3px solid", outlineOffset: 3 },
            }}
          >
            ◩ &nbsp; Inventra
          </Link>
          <Typography
            sx={{ fontSize: 11, color: "text.secondary", textAlign: "right" }}
          >
            Manaus, Amazonas
          </Typography>
        </Box>
      </Box>
      <Box
        component="main"
        sx={{
          maxWidth: 1000,
          mx: "auto",
          px: { xs: 2.25, sm: 3.125 },
          py: { xs: 4.375, sm: 8.125 },
        }}
      >
        {children}
      </Box>
    </Box>
  );
}

function PageHeading({
  eyebrow,
  title,
  children,
}: {
  eyebrow: string;
  title: string;
  children: ReactNode;
}) {
  return (
    <>
      <Typography
        sx={{
          color: "primary.main",
          fontSize: 10,
          fontWeight: 800,
          letterSpacing: ".18em",
          mb: 1.25,
        }}
      >
        {eyebrow}
      </Typography>
      <Typography
        component="h1"
        variant="h1"
        sx={{
          fontSize: "clamp(29px,4vw,48px)",
          mb: 1.25,
          overflowWrap: "anywhere",
        }}
      >
        {title}
      </Typography>
      <Typography
        sx={{
          maxWidth: 650,
          color: "text.secondary",
          fontSize: 13,
          lineHeight: 1.7,
        }}
      >
        {children}
      </Typography>
    </>
  );
}

const rowSx = {
  display: "grid",
  gridTemplateColumns: {
    xs: "minmax(0,1fr) auto",
    sm: "minmax(0,1.5fr) minmax(0,2fr) auto",
  },
  alignItems: "center",
  gap: { xs: 1, sm: 2.5 },
  p: 2.5,
};
const listSx = {
  "& > li:not(:last-child)": { borderBottom: 1, borderColor: "divider" },
};
const nameSx = { fontSize: 13, fontWeight: 700, overflowWrap: "anywhere" };
const contextSx = {
  fontSize: 12,
  color: "text.secondary",
  gridRow: { xs: 2, sm: "auto" },
  gridColumn: { xs: "1 / -1", sm: "auto" },
  overflowWrap: "anywhere",
};
const valueSx = {
  fontSize: 12,
  fontWeight: 700,
  color: "primary.main",
  whiteSpace: "nowrap",
};

export function PublicPricesView({
  query,
  products,
}: {
  query: string;
  products: PublicProduct[];
}) {
  return (
    <PublicPriceShell>
      <PageHeading
        eyebrow="OBSERVAÇÕES DA COMUNIDADE"
        title="Preços para a próxima compra."
      >
        Valores pagos em supermercados de Manaus. São registros de compras
        anteriores: preço e estoque podem mudar.
      </PageHeading>
      <Box
        component="form"
        action="/prices"
        method="get"
        sx={{
          display: "flex",
          gap: 1.25,
          maxWidth: 600,
          my: 3.5,
          alignItems: "stretch",
        }}
      >
        <TextField
          name="q"
          defaultValue={query}
          label="Buscar produto"
          placeholder="Procure um produto"
          size="small"
          slotProps={{ inputLabel: { shrink: true } }}
          sx={{ flex: 1, minWidth: 0, "& .MuiInputBase-input": { py: "11px" } }}
        />
        <Button type="submit" variant="contained" sx={{ minHeight: 44 }}>
          Buscar
        </Button>
      </Box>
      <Paper
        variant="outlined"
        sx={{ borderRadius: "13px", overflow: "hidden" }}
      >
        {products.length ? (
          <List
            disablePadding
            sx={listSx}
            aria-label="Produtos com preços compartilhados"
          >
            {products.map((product) => (
              <ListItem
                disablePadding
                key={product.slug}
                sx={{ display: "block" }}
              >
                <ListItemButton
                  component={NextLink}
                  href={`/prices/${product.slug}`}
                  sx={rowSx}
                >
                  <Typography component="strong" sx={nameSx}>
                    {product.name}
                  </Typography>
                  <Typography component="span" sx={contextSx}>
                    {product.store_count}{" "}
                    {product.store_count === 1 ? "mercado" : "mercados"} ·{" "}
                    {product.observation_count}{" "}
                    {product.observation_count === 1
                      ? "observação"
                      : "observações"}{" "}
                    · última em {dateLabel(product.last_seen)}
                  </Typography>
                  <Typography component="span" sx={valueSx}>
                    Ver preços →
                  </Typography>
                </ListItemButton>
              </ListItem>
            ))}
          </List>
        ) : (
          <Typography
            sx={{
              p: 4.75,
              textAlign: "center",
              color: "text.secondary",
              fontSize: 12,
            }}
          >
            Ainda não há preços compartilhados para esta busca.
          </Typography>
        )}
      </Paper>
    </PublicPriceShell>
  );
}

export function PublicProductView({
  product,
}: {
  product: PublicProductDetail;
}) {
  return (
    <PublicPriceShell>
      <Button component={NextLink} href="/prices" sx={{ mb: 4.375 }}>
        ← Todos os produtos
      </Button>
      <PageHeading eyebrow="PREÇOS OBSERVADOS" title={product.name}>
        {product.observation_count}{" "}
        {product.observation_count === 1 ? "observação" : "observações"} em{" "}
        {product.store_count}{" "}
        {product.store_count === 1 ? "supermercado" : "supermercados"}. Compare
        a mesma embalagem e confira a data.
      </PageHeading>
      <Paper
        variant="outlined"
        sx={{ mt: 3.5, borderRadius: "13px", overflow: "hidden" }}
      >
        <List disablePadding sx={listSx} aria-label="Preços observados">
          {product.observations.map((observation, index) => (
            <ListItem key={index} sx={rowSx}>
              <Typography component="strong" sx={nameSx}>
                {observation.store}
              </Typography>
              <Typography component="span" sx={contextSx}>
                Compra em {dateLabel(observation.issued_at)} · {product.unit}
              </Typography>
              <Typography component="span" sx={valueSx}>
                {currency(observation.unit_price)}
              </Typography>
            </ListItem>
          ))}
        </List>
      </Paper>
      <Typography
        sx={{ mt: 2.5, fontSize: 11, color: "text.secondary", lineHeight: 1.7 }}
      >
        Estes são preços pagos em compras anteriores. Não garantem o preço atual
        nem a disponibilidade do produto.
      </Typography>
    </PublicPriceShell>
  );
}
