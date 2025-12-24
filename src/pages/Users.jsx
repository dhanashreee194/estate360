import { Typography, Paper } from "@mui/material";

export default function Users() {
  return (
    <Paper sx={{ p: 3, mt: 2 }}>
      <Typography variant="h4" gutterBottom>
        User Management
      </Typography>
      <Typography>User management interface will be displayed here.</Typography>
    </Paper>
  );
}
