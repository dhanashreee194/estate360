// src/pages/Profile.jsx
import { Typography, Paper, Avatar, Box } from "@mui/material";
import { useAuth } from "../context/AuthContext";

export default function Profile() {
  const { currentUser } = useAuth();

  return (
    <Paper sx={{ p: 3, mt: 2 }}>
      <Box display="flex" alignItems="center" mb={3}>
        <Avatar sx={{ width: 64, height: 64, mr: 2 }}>
          {currentUser?.email?.charAt(0).toUpperCase()}
        </Avatar>
        <div>
          <Typography variant="h4">{currentUser?.email}</Typography>
          <Typography variant="body2" color="text.secondary">
            {currentUser?.role === "admin" ? "Administrator" : "User"}
          </Typography>
        </div>
      </Box>
      <Typography>Profile information will be displayed here.</Typography>
    </Paper>
  );
}
