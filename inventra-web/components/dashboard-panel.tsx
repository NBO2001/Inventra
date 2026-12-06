import type { ReactNode } from "react";
import { Paper, Typography } from "@mui/material";

export default function DashboardPanel({
  title,
  subtitle,
  children,
}: {
  title: string;
  subtitle: string;
  children: ReactNode;
}) {
  return (
    <Paper
      variant="outlined"
      sx={{
        p: 2.75,
        borderRadius: "15px",
        minWidth: 0,
        boxShadow: "0 8px 30px rgba(25,58,49,.045)",
      }}
    >
      <Typography
        component="h3"
        variant="h6"
        sx={{ fontSize: 15, letterSpacing: "-.025em", mb: 0.5 }}
      >
        {title}
      </Typography>
      <Typography
        sx={{
          fontSize: 11,
          color: "text.secondary",
          lineHeight: 1.6,
          mb: 2.25,
        }}
      >
        {subtitle}
      </Typography>
      {children}
    </Paper>
  );
}
