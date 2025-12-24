import { useEffect, useState } from "react";
import {
  Box,
  Button,
  CircularProgress,
  Typography,
  Paper,
  List,
  ListItem,
  ListItemText,
} from "@mui/material";
import { useAuth } from "../context/AuthContext";
import { listUserMemberships } from "../services/firestore";

export default function OrgSelector({
  onSelected = () => window.location.reload(),
}) {
  const { currentUser } = useAuth();
  const [loading, setLoading] = useState(true);
  const [companies, setCompanies] = useState([]);

  useEffect(() => {
    let active = true;
    async function run() {
      setLoading(true);
      try {
        const uid = currentUser?.uid;
        const items = uid ? await listUserMemberships(uid) : [];
        if (active)
          setCompanies(
            items.filter((m) => (m.status || "active") === "active")
          );
      } finally {
        if (active) setLoading(false);
      }
    }
    run();
    return () => {
      active = false;
    };
  }, [currentUser?.uid]);

  const selectCompany = (companyId) => {
    if (!companyId) return;
    localStorage.setItem("currentCompanyId", companyId);
    onSelected(companyId);
  };

  if (loading) {
    return (
      <Box
        display="flex"
        justifyContent="center"
        alignItems="center"
        minHeight="50vh"
      >
        <CircularProgress />
      </Box>
    );
  }

  return (
    <Box
      display="flex"
      justifyContent="center"
      alignItems="center"
      minHeight="70vh"
      p={2}
    >
      <Paper elevation={1} sx={{ maxWidth: 520, width: "100%", p: 3 }}>
        <Typography variant="h6" gutterBottom>
          Select your organisation
        </Typography>
        {companies.length === 0 ? (
          <Typography variant="body2" color="text.secondary">
            You are not a member of any active organisations yet.
          </Typography>
        ) : (
          <List>
            {companies.map((m) => (
              <ListItem
                key={m.companyId}
                secondaryAction={
                  <Button
                    variant="contained"
                    onClick={() => selectCompany(m.companyId)}
                  >
                    Select
                  </Button>
                }
              >
                <ListItemText
                  primary={m.companyId}
                  secondary={`Role: ${m.role || "member"}`}
                />
              </ListItem>
            ))}
          </List>
        )}
      </Paper>
    </Box>
  );
}
