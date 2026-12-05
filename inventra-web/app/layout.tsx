import type { Metadata } from "next";
import { AppRouterCacheProvider } from "@mui/material-nextjs/v16-appRouter";
import InventraThemeProvider from "./providers";
import "./globals.css";

export const metadata: Metadata = {
  title: "Inventra — suas compras, com clareza",
  description: "Entenda os gastos do mercado e planeje a próxima compra em Manaus.",
  robots: { index: false, follow: false },
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="pt-BR">
      <body>
        <AppRouterCacheProvider options={{ enableCssLayer: true }}>
          <InventraThemeProvider>{children}</InventraThemeProvider>
        </AppRouterCacheProvider>
      </body>
    </html>
  );
}
