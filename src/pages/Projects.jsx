import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import {
  Box,
  Button,
  Container,
  Typography,
  Paper,
  Tooltip,
  CircularProgress,
  Alert,
  Snackbar,
  useTheme,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  TextField,
} from "@mui/material";
import { DataGrid, GridToolbar, GridActionsCellItem } from "@mui/x-data-grid";
import {
  Add as AddIcon,
  Visibility as ViewIcon,
  Edit as EditIcon,
  Delete as DeleteIcon,
  ArrowBack as ArrowBackIcon,
} from "@mui/icons-material";
import { useAuth } from "../context/AuthContext";
import {
  getProjects,
  deleteProject,
  DEFAULT_COMPANY_ID,
} from "../services/firestore";

const Projects = () => {
  const { currentUser, isAdmin } = useAuth();
  const orgId = DEFAULT_COMPANY_ID;
  const navigate = useNavigate();
  const [projects, setProjects] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [snackbar, setSnackbar] = useState({
    open: false,
    message: "",
    severity: "success",
  });
  const theme = useTheme();

  useEffect(() => {
    const fetchProjects = async () => {
      try {
        setLoading(true);
        if (!currentUser?.uid) return;
        const projectsData = await getProjects(
          DEFAULT_COMPANY_ID,
          currentUser.uid
        );
        setProjects(projectsData);
      } catch (err) {
        console.error("Error fetching projects:", err);
        setError("Failed to load projects. Please try again.");
        showSnackbar("Failed to load projects", "error");
      } finally {
        setLoading(false);
      }
    };

    fetchProjects();
  }, [currentUser]);

  const showSnackbar = (message, severity = "success") =>
    setSnackbar({ open: true, message, severity });
  const handleCloseSnackbar = () =>
    setSnackbar((prev) => ({ ...prev, open: false }));

  const handleRowClick = (params) => navigate(`/projects/${params.id}`);
  const handleViewClick = (id, e) => {
    e.stopPropagation();
    navigate(`/projects/${id}`);
  };
  const handleEditClick = (id, e) => {
    e.stopPropagation();
    navigate(`/projects/${id}/edit`);
  };
  const handleDeleteClick = async (id, e) => {
    e.stopPropagation();
    if (window.confirm("Are you sure you want to delete this project?")) {
      try {
        await deleteProject(orgId, id);
        setProjects((prev) => prev.filter((p) => p.id !== id));
        showSnackbar("Project deleted successfully", "success");
      } catch (err) {
        console.error("Error deleting project:", err);
        showSnackbar("Failed to delete project", "error");
      }
    }
  };
  const handleNewProject = (e) => {
    e.preventDefault();
    navigate("/projects/new");
  };

  const columns = [
    { field: "name", headerName: "Project Name", flex: 1, minWidth: 200 },
    {
      field: "description",
      headerName: "Description",
      flex: 2,
      minWidth: 300,
      renderCell: (params) => (
        <Box sx={{ whiteSpace: "normal", lineHeight: "normal", py: 1 }}>
          {params.value || "No description"}
        </Box>
      ),
    },
    { field: "location", headerName: "Location", flex: 1, minWidth: 150 },
    {
      field: "createdAt",
      headerName: "Created",
      type: "date",
      width: 150,
      // MUI X v8: valueGetter/valueFormatter receive the value directly
      valueGetter: (value) =>
        value ? (value instanceof Date ? value : new Date(value)) : null,
      valueFormatter: (value) => {
        if (!value) return "N/A";
        const d = value instanceof Date ? value : new Date(value);
        return d.toLocaleDateString();
      },
    },
    {
      field: "actions",
      type: "actions",
      headerName: "Actions",
      width: 150,
      getActions: (params) => [
        <GridActionsCellItem
          icon={
            <Tooltip title="View">
              <ViewIcon color="primary" />
            </Tooltip>
          }
          label="View"
          onClick={(e) => handleViewClick(params.id, e)}
        />,
        <GridActionsCellItem
          icon={
            <Tooltip title="Edit">
              <EditIcon color="primary" />
            </Tooltip>
          }
          label="Edit"
          onClick={(e) => handleEditClick(params.id, e)}
          disabled={!(isAdmin || params.row?.createdBy === currentUser?.uid)}
        />,
        <GridActionsCellItem
          icon={
            <Tooltip title="Delete">
              <DeleteIcon color="error" />
            </Tooltip>
          }
          label="Delete"
          onClick={(e) => handleDeleteClick(params.id, e)}
          disabled={!(isAdmin || params.row?.createdBy === currentUser?.uid)}
        />,
      ],
    },
  ];

  if (loading) {
    return (
      <Box
        sx={{
          display: "flex",
          justifyContent: "center",
          alignItems: "center",
          height: "60vh",
        }}
      >
        <CircularProgress />
      </Box>
    );
  }

  if (error) {
    return (
      <Container maxWidth="lg" sx={{ mt: 4, mb: 4 }}>
        <Alert severity="error">{error}</Alert>
      </Container>
    );
  }

  return (
    <Container maxWidth="xl" sx={{ mt: 4, mb: 6 }}>
      <Box
        sx={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          mb: 3,
        }}
      >
        <Box sx={{ display: "flex", alignItems: "center", gap: 2 }}>
          <Button
            variant="text"
            startIcon={<ArrowBackIcon />}
            onClick={() => navigate("/dashboard")}
          >
            Back to Dashboard
          </Button>
          <Typography component="h1" variant="h4">
            Projects
          </Typography>
        </Box>
        <Box sx={{ display: "flex", gap: 1 }}>
          {isAdmin && (
            <Button
              variant="contained"
              startIcon={<AddIcon />}
              onClick={handleNewProject}
              sx={{
                "&:hover": { transform: "translateY(-2px)", boxShadow: 2 },
                transition: "all 0.2s",
              }}
            >
              New Project
            </Button>
          )}
        </Box>
      </Box>

      <Paper sx={{ height: 600, width: "100%", p: 2 }}>
        <DataGrid
          rows={projects}
          columns={columns}
          pageSize={10}
          rowsPerPageOptions={[5, 10, 25]}
          disableSelectionOnClick
          onRowClick={handleRowClick}
          components={{ Toolbar: GridToolbar }}
          sx={{
            "& .MuiDataGrid-row": { cursor: "pointer" },
            "& .MuiDataGrid-row:hover": {
              backgroundColor: theme.palette.action.hover,
            },
          }}
        />
      </Paper>

      <Snackbar
        open={snackbar.open}
        autoHideDuration={6000}
        onClose={handleCloseSnackbar}
        anchorOrigin={{ vertical: "bottom", horizontal: "right" }}
      >
        <Alert
          onClose={handleCloseSnackbar}
          severity={snackbar.severity}
          sx={{ width: "100%" }}
        >
          {snackbar.message}
        </Alert>
      </Snackbar>
    </Container>
  );
};

export default Projects;
