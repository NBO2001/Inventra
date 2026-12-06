import { Typography } from "@mui/material";
import type { ReactNode } from "react";

export default function FeatureHeading({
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
        variant="h3"
        sx={{ fontSize: "clamp(28px,3vw,39px)", mb: 1 }}
      >
        {title}
      </Typography>
      <Typography
        sx={{
          fontSize: 13,
          color: "text.secondary",
          lineHeight: 1.7,
          maxWidth: 650,
          mb: 3,
        }}
      >
        {children}
      </Typography>
    </>
  );
}
