import { Avatar, Box, Button, Typography } from "@mui/material";
import Icon from "./icon";

export default function Empty({
  title,
  text,
  action,
}: {
  title: string;
  text: string;
  action: () => void;
}) {
  return (
    <Box sx={{ textAlign: "center", py: 4.625, px: 2.5 }}>
      <Avatar
        variant="rounded"
        sx={{
          mx: "auto",
          mb: 1.75,
          width: 46,
          height: 46,
          bgcolor: "#eff7f1",
          color: "#4b9d7a",
          borderRadius: "12px",
        }}
      >
        <Icon name="receipt" size={27} />
      </Avatar>
      <Typography sx={{ fontSize: 12, fontWeight: 700 }}>{title}</Typography>
      <Typography
        sx={{
          fontSize: 11,
          color: "text.secondary",
          maxWidth: 220,
          mx: "auto",
          mt: 1,
          mb: 1.875,
        }}
      >
        {text}
      </Typography>
      <Button onClick={action} endIcon={<Icon name="arrow" size={15} />}>
        Adicionar nota
      </Button>
    </Box>
  );
}
