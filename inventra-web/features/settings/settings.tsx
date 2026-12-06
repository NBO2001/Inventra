import {
  Alert,
  Box,
  FormControl,
  FormControlLabel,
  FormLabel,
  LinearProgress,
  Paper,
  Radio,
  RadioGroup,
  Typography,
} from "@mui/material";
import Icon from "../../components/icon";
import FeatureHeading from "../../components/feature-heading";
import type { useCatalog } from "../workspace/use-catalog";
type Props = Pick<
  ReturnType<typeof useCatalog>,
  "shareMode" | "savingSettings" | "saveSettings"
>;

const options = [
  ["ask", "Perguntar em cada nota", "Escolha ao importar cada nova nota."],
  [
    "always",
    "Compartilhar notas futuras",
    "Ative expressamente e confira a escolha em cada importação.",
  ],
  [
    "never",
    "Não compartilhar notas futuras",
    "Mantenha seus preços somente no histórico privado.",
  ],
] as const;

export default function SharingSettings({
  shareMode,
  savingSettings,
  saveSettings,
}: Props) {
  return (
    <Box component="section" sx={{ maxWidth: 760 }}>
      <FeatureHeading
        eyebrow="SUAS PREFERÊNCIAS"
        title="Você decide o que compartilha."
      >
        Esta escolha vale somente para notas futuras. Você pode mudar a decisão
        em uma nota específica depois.
      </FeatureHeading>
      <Paper
        variant="outlined"
        sx={{ p: { xs: 2, sm: 3.5 }, borderRadius: "15px" }}
      >
        <FormControl fullWidth disabled={savingSettings}>
          <FormLabel
            id="sharing-settings-label"
            sx={{ color: "text.primary", fontWeight: 700, fontSize: 15 }}
          >
            Compartilhamento de preços
          </FormLabel>
          <Typography
            id="sharing-settings-help"
            sx={{
              fontSize: 12,
              color: "text.secondary",
              lineHeight: 1.6,
              mt: 1,
              mb: 2,
            }}
          >
            Publicamos apenas produto, preço, supermercado e data aproximada.
            Nunca a nota completa ou os dados do consumidor.
          </Typography>
          <RadioGroup
            aria-labelledby="sharing-settings-label"
            aria-describedby="sharing-settings-help"
            aria-busy={savingSettings}
            name="share-mode"
            value={shareMode}
            onChange={(_, value) => {
              const option = options.find(([mode]) => mode === value);
              if (option) saveSettings(option[0]);
            }}
            sx={{ gap: 1 }}
          >
            {options.map(([mode, title, description]) => (
              <FormControlLabel
                key={mode}
                value={mode}
                control={<Radio />}
                label={
                  <>
                    <Typography
                      component="span"
                      sx={{ display: "block", fontSize: 13, fontWeight: 700 }}
                    >
                      {title}
                    </Typography>
                    <Typography
                      component="span"
                      sx={{
                        display: "block",
                        fontSize: 11,
                        color: "text.secondary",
                        mt: 0.5,
                      }}
                    >
                      {description}
                    </Typography>
                  </>
                }
                sx={{
                  m: 0,
                  p: 1.5,
                  minHeight: 64,
                  border: 1,
                  borderColor: shareMode === mode ? "primary.main" : "divider",
                  bgcolor:
                    shareMode === mode ? "primary.light" : "background.paper",
                  borderRadius: "10px",
                }}
              />
            ))}
          </RadioGroup>
          {savingSettings && (
            <Box role="status" sx={{ mt: 2 }}>
              <Typography sx={{ fontSize: 12, mb: 1 }}>
                Salvando preferência...
              </Typography>
              <LinearProgress aria-label="Salvando preferência" />
            </Box>
          )}
        </FormControl>
      </Paper>
      <Alert
        severity="info"
        icon={<Icon name="shield" />}
        sx={{ mt: 2.25, bgcolor: "primary.light", color: "primary.dark" }}
      >
        Você pode retirar uma contribuição abrindo a nota no seu histórico.
        Páginas já armazenadas por buscadores podem demorar para desaparecer.
      </Alert>
    </Box>
  );
}
