import { Typography, Paper } from "@mui/material";

export default function Settings() {
  return (
    <Paper sx={{ p: 3, mt: 2 }}>
      <Typography variant="h4" gutterBottom>
        Settings
      </Typography>
      <Typography>Application settings will be displayed here.</Typography>
    </Paper>
  );
}
