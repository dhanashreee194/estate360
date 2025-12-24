// src/pages/Dashboard.jsx
import {
  Box,
  Typography,
  Paper,
  Grid,
  Card,
  CardContent,
  Avatar,
  Divider,
  List,
  ListItem,
  ListItemAvatar,
  ListItemText,
  Button,
  useTheme,
  alpha,
  TextField,
  Stack,
} from "@mui/material";
import {
  Assignment as AssignmentIcon,
  Notifications as NotificationsIcon,
  Person as PersonIcon,
  Add as AddIcon,
  ArrowForward as ArrowForwardIcon,
  CheckCircle as CheckCircleIcon,
  Pending as PendingIcon,
} from "@mui/icons-material";
import { useAuth } from "../context/AuthContext";
import { useNavigate } from "react-router-dom";
import { useState, useEffect } from "react";
import { format } from "date-fns";
import { DEFAULT_COMPANY_ID, getProjects } from "../services/firestore";
import { Link as RouterLink } from "react-router-dom";

export default function Dashboard() {
  const { currentUser } = useAuth();
  const theme = useTheme();
  const navigate = useNavigate();
  const [projectList, setProjectList] = useState([]);
  const [selectedProjectId, setSelectedProjectId] = useState("");

  useEffect(() => {
    console.log("selectedProjectId", selectedProjectId);
  }, [selectedProjectId]);

  useEffect(() => {
    let alive = true;
    (async () => {
      if (!currentUser?.uid) return;
      const items = await getProjects(DEFAULT_COMPANY_ID, currentUser.uid);
      if (alive) setProjectList(items);
    })();
    return () => {
      alive = false;
    };
  }, [currentUser?.uid]);

  // Mock data - replace with actual data from your API
  const stats = [
    {
      title: "Total Projects",
      value: "12",
      icon: <AssignmentIcon />,
      getColor: (t) => t.palette.primary.main,
      getBgColor: (t) => alpha(t.palette.primary.main, 0.1),
    },
    {
      title: "Active Tasks",
      value: "8",
      icon: <CheckCircleIcon />,
      getColor: (t) => t.palette.success.main,
      getBgColor: (t) => alpha(t.palette.success.main, 0.1),
    },
    {
      title: "Pending",
      value: "3",
      icon: <PendingIcon />,
      getColor: (t) => t.palette.warning.main,
      getBgColor: (t) => alpha(t.palette.warning.main, 0.1),
    },
    {
      title: "Notifications",
      value: "5",
      icon: <NotificationsIcon />,
      getColor: (t) => t.palette.info.main,
      getBgColor: (t) => alpha(t.palette.info.main, 0.1),
    },
  ];

  const recentActivity = [
    {
      id: 1,
      user: "John Doe",
      action: "created a new project",
      time: "2 hours ago",
      avatar: "JD",
    },
    {
      id: 2,
      user: "Jane Smith",
      action: "updated project details",
      time: "5 hours ago",
      avatar: "JS",
    },
    {
      id: 3,
      user: "Alex Johnson",
      action: "commented on Task #123",
      time: "1 day ago",
      avatar: "AJ",
    },
    {
      id: 4,
      user: "You",
      action: "completed Project X",
      time: "2 days ago",
      avatar: currentUser?.email?.charAt(0).toUpperCase(),
    },
  ];

  const quickActions = [
    {
      title: "New Project",
      icon: <AddIcon />,
      action: () => navigate("/projects/new"),
    },
    {
      title: "View Projects",
      icon: <AssignmentIcon />,
      action: () => navigate("/projects"),
    },
    {
      title: "KPIs Dashboard",
      icon: <AssignmentIcon />,
      action: () => navigate("/dashboard/kpis"),
    },
  ];

  return (
    <Box>
      {/* Welcome Section */}
      <Box sx={{ mb: 4 }}>
        <Typography variant="h4" component="h1" gutterBottom>
          Welcome back,{" "}
          {currentUser?.displayName || currentUser?.email?.split("@")[0]}! 👋
        </Typography>
        <Typography variant="subtitle1" color="text.secondary">
          {format(new Date(), "EEEE, MMMM d, yyyy")}
        </Typography>
      </Box>

      {/* Stats Cards */}
      <Grid container spacing={3} sx={{ mb: 4 }}>
        {stats.map((stat, index) => (
          <Grid item xs={12} sm={6} md={3} key={index}>
            <Card
              sx={{
                height: "100%",
                borderRadius: 2,
                boxShadow:
                  "0 4px 6px -1px rgba(0, 0, 0, 0.1), 0 2px 4px -1px rgba(0, 0, 0, 0.06)",
                transition: "transform 0.2s, box-shadow 0.2s",
                "&:hover": {
                  transform: "translateY(-4px)",
                  boxShadow:
                    "0 10px 15px -3px rgba(0, 0, 0,0.1), 0 4px 6px -2px rgba(0, 0, 0, 0.05)",
                },
              }}
            >
              <CardContent>
                <Box
                  sx={{
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                  }}
                >
                  <Box>
                    <Typography
                      variant="h6"
                      color="text.secondary"
                      gutterBottom
                    >
                      {stat.title}
                    </Typography>
                    <Typography
                      variant="h4"
                      component="div"
                      sx={{ fontWeight: "bold" }}
                    >
                      {stat.value}
                    </Typography>
                  </Box>
                  <Avatar
                    sx={{
                      bgcolor: (t) => stat.getBgColor(t),
                      color: (t) => stat.getColor(t),
                      width: 48,
                      height: 48,
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                    }}
                  >
                    {stat.icon}
                  </Avatar>
                </Box>
              </CardContent>
            </Card>
          </Grid>
        ))}
      </Grid>

      <Grid container spacing={3}>
        {/* Recent Activity */}
        <Grid item xs={12} md={8}>
          <Paper
            elevation={0}
            sx={{
              p: 3,
              borderRadius: 2,
              height: "100%",
              border: `1px solid ${theme.palette.divider}`,
            }}
          >
            <Box
              sx={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                mb: 3,
              }}
            >
              <Typography variant="h6" component="h2">
                Recent Activity
              </Typography>
              <Button
                size="small"
                endIcon={<ArrowForwardIcon />}
                onClick={() => console.log("View all activity")}
              >
                View All
              </Button>
            </Box>
            <List sx={{ width: "100%" }}>
              {recentActivity.map((activity, index) => (
                <div key={activity.id}>
                  <ListItem alignItems="flex-start" sx={{ px: 0 }}>
                    <ListItemAvatar>
                      <Avatar alt={activity.user}>{activity.avatar}</Avatar>
                    </ListItemAvatar>
                    <ListItemText
                      primary={
                        <Typography variant="body1" component="span">
                          <strong>{activity.user}</strong> {activity.action}
                        </Typography>
                      }
                      secondary={
                        <Typography variant="caption" color="text.secondary">
                          {activity.time}
                        </Typography>
                      }
                    />
                  </ListItem>
                  {index < recentActivity.length - 1 && (
                    <Divider variant="inset" component="li" />
                  )}
                </div>
              ))}
            </List>
          </Paper>
        </Grid>

        {/* Quick Actions */}
        <Grid item xs={12} md={4}>
          <Paper
            elevation={0}
            sx={{
              p: 3,
              borderRadius: 2,
              height: "100%",
              border: `1px solid ${theme.palette.divider}`,
            }}
          >
            <Typography variant="h6" component="h2" gutterBottom>
              Quick Actions
            </Typography>
            <Box sx={{ display: "flex", flexDirection: "column", gap: 2 }}>
              {quickActions.map((action, index) => (
                <Button
                  key={index}
                  variant="outlined"
                  startIcon={action.icon}
                  onClick={action.action}
                  fullWidth
                  sx={{
                    justifyContent: "flex-start",
                    py: 1.5,
                    textTransform: "none",
                    borderColor: theme.palette.divider,
                    "&:hover": {
                      borderColor: theme.palette.primary.main,
                      backgroundColor: (t) =>
                        alpha(t.palette.primary.main, 0.04),
                    },
                  }}
                >
                  {action.title}
                </Button>
              ))}
            </Box>

            {/* Project Tools */}
            <Box
              sx={{
                mt: 4,
                pt: 2,
                borderTop: `1px solid ${theme.palette.divider}`,
              }}
            >
              <Typography variant="subtitle1" gutterBottom>
                Project Tools
              </Typography>
              <Stack direction="row" spacing={1} sx={{ mb: 1 }}>
                <TextField
                  select
                  size="small"
                  label="Project"
                  value={selectedProjectId}
                  onChange={(e) => setSelectedProjectId(e.target.value)}
                  SelectProps={{ native: true }}
                  fullWidth
                >
                  <option value="" disabled>
                    Select project
                  </option>
                  {projectList.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name || p.id}
                    </option>
                  ))}
                </TextField>
              </Stack>
              <Stack direction="row" spacing={1} sx={{ flexWrap: "wrap" }}>
                <Button
                  size="small"
                  variant="outlined"
                  disabled={!selectedProjectId}
                  component={RouterLink}
                  to={`/projects/${encodeURIComponent(
                    selectedProjectId
                  )}/budgets`}
                >
                  Budgets
                </Button>
                <Button
                  size="small"
                  variant="outlined"
                  disabled={!selectedProjectId}
                  component={RouterLink}
                  to={`/projects/${selectedProjectId}/expenses`}
                >
                  Expenses
                </Button>
                <Button
                  size="small"
                  variant="outlined"
                  disabled={!selectedProjectId}
                  component={RouterLink}
                  to={`/projects/${selectedProjectId}/finance`}
                >
                  Finance
                </Button>

                <Button
                  size="small"
                  variant="outlined"
                  disabled={!selectedProjectId}
                  component={RouterLink}
                  to={`/projects/${selectedProjectId}/documents`}
                >
                  Documents
                </Button>
              </Stack>
            </Box>
          </Paper>
        </Grid>
      </Grid>
    </Box>
  );
}
