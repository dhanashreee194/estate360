import React, { useState, useEffect } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { useFormik } from "formik";
import * as Yup from "yup";
import {
  Box,
  Button,
  Container,
  TextField,
  Typography,
  Paper,
  CircularProgress,
  Alert,
  Snackbar,
  useTheme,
  Divider,
  Chip,
} from "@mui/material";
import {
  ArrowBack as ArrowBackIcon,
  Save as SaveIcon,
  LocationOn as LocationIcon,
} from "@mui/icons-material";
import { useAuth } from "../context/AuthContext";
import {
  getProjectById,
  updateProject,
  isProjectOwner,
  DEFAULT_COMPANY_ID,
  resolveProjectId,
} from "../services/firestore";

const validationSchema = Yup.object({
  name: Yup.string()
    .required("Project name is required")
    .max(100, "Name must be at most 100 characters"),
  description: Yup.string().max(
    500,
    "Description must be at most 500 characters"
  ),
  location: Yup.string()
    .required("Location is required")
    .max(200, "Location must be at most 200 characters"),
  status: Yup.string()
    .oneOf(
      ["Planning", "In Progress", "On Hold", "Completed", "Cancelled"],
      "Invalid status"
    )
    .required("Status is required"),
});

const EditProject = () => {
  const { projectId } = useParams();
  const { currentUser, isAdmin } = useAuth();
  const navigate = useNavigate();
  const theme = useTheme();
  const orgId = DEFAULT_COMPANY_ID;

  useEffect(() => {
    let active = true;
    (async () => {
      if (!projectId) return;
      const resolved = await resolveProjectId(orgId, projectId);
      if (active && resolved && resolved !== projectId) {
        navigate(`/projects/${resolved}/edit`, { replace: true });
      }
    })();
    return () => {
      active = false;
    };
  }, [orgId, projectId, navigate]);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [snackbar, setSnackbar] = useState({
    open: false,
    message: "",
    severity: "success",
  });
  const [initialValues, setInitialValues] = useState({
    name: "",
    description: "",
    location: "",
    status: "Planning",
  });

  // Fetch project data
  useEffect(() => {
    const fetchProject = async () => {
      try {
        setLoading(true);

        // Ensure auth context is ready
        if (!currentUser) {
          return;
        }

        // Check if user is authorized to edit this project
        const isOwner = await isProjectOwner(orgId, projectId, currentUser.uid);
        if (!isOwner && !isAdmin) {
          throw new Error("You do not have permission to edit this project");
        }

        const projectData = await getProjectById(orgId, projectId);

        setInitialValues({
          name: projectData.name || "",
          description: projectData.description || "",
          location: projectData.location || "",
          status: projectData.status || "Planning",
        });
      } catch (err) {
        console.error("Error fetching project:", err);
        setError(err.message || "Failed to load project");
      } finally {
        setLoading(false);
      }
    };

    if (projectId && currentUser) {
      fetchProject();
    }
  }, [projectId, currentUser, isAdmin]);

  const formik = useFormik({
    initialValues,
    validationSchema,
    enableReinitialize: true,
    onSubmit: async (values, { setSubmitting }) => {
      try {
        setSubmitting(true);

        await updateProject(orgId, projectId, {
          ...values,
          updatedAt: new Date().toISOString(),
        });

        showSnackbar("Project updated successfully!", "success");
        setTimeout(() => {
          navigate(`/projects/${projectId}`);
        }, 1500);
      } catch (err) {
        console.error("Error updating project:", err);
        showSnackbar("Failed to update project. Please try again.", "error");
      } finally {
        setSubmitting(false);
      }
    },
  });

  const showSnackbar = (message, severity = "success") => {
    setSnackbar({ open: true, message, severity });
  };

  const handleCloseSnackbar = () => {
    setSnackbar((prev) => ({ ...prev, open: false }));
  };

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
      <Container maxWidth="md" sx={{ mt: 4 }}>
        <Alert severity="error" sx={{ mb: 3 }}>
          {error}
        </Alert>
        <Button
          variant="outlined"
          startIcon={<ArrowBackIcon />}
          onClick={() => navigate(-1)}
        >
          Go Back
        </Button>
      </Container>
    );
  }

  return (
    <Container maxWidth="md" sx={{ mt: 4, mb: 6 }}>
      <Button
        startIcon={<ArrowBackIcon />}
        onClick={() => navigate(-1)}
        sx={{ mb: 3 }}
      >
        Back to Project
      </Button>

      <Paper elevation={2} sx={{ p: 4 }}>
        <Box
          sx={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            mb: 4,
          }}
        >
          <Typography component="h1" variant="h4">
            Edit Project
          </Typography>
          <Chip
            label={formik.values.status}
            color={
              formik.values.status === "Completed"
                ? "success"
                : formik.values.status === "In Progress"
                ? "primary"
                : formik.values.status === "On Hold"
                ? "warning"
                : formik.values.status === "Cancelled"
                ? "error"
                : "default"
            }
            size="small"
          />
        </Box>

        <Divider sx={{ mb: 4 }} />

        <Box component="form" onSubmit={formik.handleSubmit}>
          <TextField
            fullWidth
            id="name"
            name="name"
            label="Project Name"
            value={formik.values.name}
            onChange={formik.handleChange}
            onBlur={formik.handleBlur}
            error={formik.touched.name && Boolean(formik.errors.name)}
            helperText={formik.touched.name && formik.errors.name}
            margin="normal"
            variant="outlined"
            disabled={formik.isSubmitting}
            autoFocus
          />

          <Box sx={{ display: "flex", gap: 2, mt: 2 }}>
            <TextField
              fullWidth
              id="location"
              name="location"
              label="Location"
              value={formik.values.location}
              onChange={formik.handleChange}
              onBlur={formik.handleBlur}
              error={formik.touched.location && Boolean(formik.errors.location)}
              helperText={formik.touched.location && formik.errors.location}
              margin="normal"
              variant="outlined"
              disabled={formik.isSubmitting}
              InputProps={{
                startAdornment: <LocationIcon color="action" sx={{ mr: 1 }} />,
              }}
            />

            <TextField
              fullWidth
              select
              id="status"
              name="status"
              label="Status"
              value={formik.values.status}
              onChange={formik.handleChange}
              onBlur={formik.handleBlur}
              error={formik.touched.status && Boolean(formik.errors.status)}
              helperText={formik.touched.status && formik.errors.status}
              margin="normal"
              variant="outlined"
              disabled={formik.isSubmitting}
              SelectProps={{
                native: true,
              }}
            >
              <option value="Planning">Planning</option>
              <option value="In Progress">In Progress</option>
              <option value="On Hold">On Hold</option>
              <option value="Completed">Completed</option>
              <option value="Cancelled">Cancelled</option>
            </TextField>
          </Box>

          <TextField
            fullWidth
            id="description"
            name="description"
            label="Description"
            value={formik.values.description}
            onChange={formik.handleChange}
            onBlur={formik.handleBlur}
            error={
              formik.touched.description && Boolean(formik.errors.description)
            }
            helperText={
              formik.touched.description
                ? formik.errors.description || " "
                : "Project description (max 500 characters)"
            }
            margin="normal"
            variant="outlined"
            multiline
            rows={6}
            disabled={formik.isSubmitting}
          />

          {/* Add more fields here as needed */}

          <Box
            sx={{ mt: 4, display: "flex", justifyContent: "flex-end", gap: 2 }}
          >
            <Button
              variant="outlined"
              onClick={() => navigate(-1)}
              disabled={formik.isSubmitting}
            >
              Cancel
            </Button>
            <Button
              type="submit"
              variant="contained"
              color="primary"
              disabled={!formik.isValid || formik.isSubmitting || !formik.dirty}
              startIcon={
                formik.isSubmitting ? (
                  <CircularProgress size={20} />
                ) : (
                  <SaveIcon />
                )
              }
              sx={{ minWidth: 120 }}
            >
              {formik.isSubmitting ? "Saving..." : "Save Changes"}
            </Button>
          </Box>
        </Box>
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

export default EditProject;
