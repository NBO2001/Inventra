"use client";

import { createTheme, type ThemeOptions } from "@mui/material/styles";

const headingFont = "Manrope, 'DM Sans', sans-serif";

// Mirror globals.css while screens migrate; keep the existing CSS authoritative.
const themeOptions = {
  palette: {
    mode: "light",
    primary: { main: "#146751", dark: "#0b473c", light: "#e2f4eb", contrastText: "#fff" },
    background: { default: "#f7f9f6", paper: "#fff" },
    text: { primary: "#1c3130", secondary: "#71817e" },
    divider: "#e6eae6",
    error: { main: "#9b403d" },
    success: { main: "#2b7a4a" },
  },
  typography: {
    fontFamily: "'DM Sans', Arial, sans-serif",
    h1: { fontFamily: headingFont, fontWeight: 800, letterSpacing: "-0.045em" },
    h2: { fontFamily: headingFont, fontWeight: 700 },
    h3: { fontFamily: headingFont, fontWeight: 700 },
    h4: { fontFamily: headingFont, fontWeight: 700 },
    h5: { fontFamily: headingFont, fontWeight: 700 },
    h6: { fontFamily: headingFont, fontWeight: 700 },
    button: { textTransform: "none", fontWeight: 800 },
  },
  spacing: 8,
  shape: { borderRadius: 9 },
  // Match the existing phone and compact-desktop layout thresholds.
  breakpoints: { values: { xs: 0, sm: 760, md: 1100, lg: 1200, xl: 1536 } },
} satisfies ThemeOptions;

export const inventraTheme = createTheme(themeOptions);
