"use client";

import CssBaseline from "@mui/material/CssBaseline";
import type { ReactNode } from "react";
import { ThemeProvider } from "@mui/material/styles";
import { inventraTheme } from "./theme";

export default function InventraThemeProvider({
  children,
}: Readonly<{ children: ReactNode }>) {
  return (
    <ThemeProvider theme={inventraTheme}>
      <CssBaseline />
      {children}
    </ThemeProvider>
  );
}
