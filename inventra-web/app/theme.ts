"use client";

import { createTheme, type ThemeOptions } from "@mui/material/styles";

const headingFont = "Manrope, 'DM Sans', sans-serif";

// Shared Inventra tokens. Migrated screens use MUI sx; legacy features migrate in stages.
const themeOptions = {
  palette: {
    mode: "light",
    primary: {
      main: "#146751",
      dark: "#0b473c",
      light: "#e2f4eb",
      contrastText: "#fff",
    },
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
  components: {
    MuiButton: {
      defaultProps: { disableElevation: true },
      styleOverrides: {
        root: { fontSize: 12, padding: "10px 16px", minHeight: 40 },
      },
    },
    MuiButtonBase: {
      styleOverrides: {
        root: {
          "&.Mui-focusVisible": {
            outline: "3px solid #146751",
            outlineOffset: -3,
          },
        },
      },
    },
    MuiAlert: { styleOverrides: { root: { fontSize: 12 } } },
  },
  spacing: 8,
  shape: { borderRadius: 9 },
  // Match the existing phone and compact-desktop layout thresholds.
  breakpoints: { values: { xs: 0, sm: 760, md: 1100, lg: 1200, xl: 1536 } },
} satisfies ThemeOptions;

export const inventraTheme = createTheme(themeOptions);
