import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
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
  Autocomplete,
} from "@mui/material";
import {
  ArrowBack as ArrowBackIcon,
  Save as SaveIcon,
} from "@mui/icons-material";
import { useAuth } from "../context/AuthContext";
import { addProject, DEFAULT_COMPANY_ID } from "../services/firestore";

console.log("CreateProject component loaded");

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
  locationLat: Yup.number().nullable(),
  locationLng: Yup.number().nullable(),
});

const CreateProject = () => {
  console.log("CreateProject component rendered");
  const { currentUser } = useAuth();
  const navigate = useNavigate();
  const theme = useTheme();
  const [loading, setLoading] = useState(false);
  const [snackbar, setSnackbar] = useState({
    open: false,
    message: "",
    severity: "success",
  });
  const [locOptions, setLocOptions] = useState([]);
  const [locLoading, setLocLoading] = useState(false);
  const [locInput, setLocInput] = useState("");

  const formik = useFormik({
    initialValues: {
      name: "",
      description: "",
      location: "",
      locationLat: null,
      locationLng: null,
    },
    validationSchema,
    onSubmit: async (values, { resetForm }) => {
      try {
        setLoading(true);
        console.log("UID", currentUser?.uid);
        await addProject(DEFAULT_COMPANY_ID, values, currentUser.uid);
        showSnackbar("Project created successfully!", "success");
        resetForm();
        setTimeout(() => navigate("/projects"), 1500);
      } catch (error) {
        console.error(
          "Error creating project:",
          error?.code || error?.name,
          error?.message || error
        );
        const detailedMessage = error?.code
          ? `Create failed: ${error.code}${
              error?.message ? ` - ${error.message}` : ""
            }`
          : "Failed to create project. Please try again.";
        showSnackbar(detailedMessage, "error");
      } finally {
        setLoading(false);
      }
    },
  });

  const showSnackbar = (message, severity = "success") => {
    setSnackbar({ open: true, message, severity });
  };

  const handleCloseSnackbar = () => {
    setSnackbar((prev) => ({ ...prev, open: false }));
  };

  return (
    <Container maxWidth="md" sx={{ mt: 4, mb: 6 }}>
      <Button
        startIcon={<ArrowBackIcon />}
        onClick={() => navigate(-1)}
        sx={{ mb: 3 }}
      >
        Back to Projects
      </Button>

      <Paper elevation={2} sx={{ p: 4 }}>
        <Typography component="h1" variant="h4" gutterBottom>
          Create New Project
        </Typography>

        <Box component="form" onSubmit={formik.handleSubmit} sx={{ mt: 3 }}>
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
            disabled={loading}
            autoFocus
          />

          <Autocomplete
            freeSolo
            options={locOptions}
            loading={locLoading}
            getOptionLabel={(opt) =>
              typeof opt === "string" ? opt : opt.label
            }
            value={formik.values.location || ""}
            inputValue={locInput}
            onInputChange={async (_e, value) => {
              setLocInput(value);
              if (!value || value.length < 3) {
                setLocOptions([]);
                return;
              }
              try {
                setLocLoading(true);
                const url = `https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(
                  value
                )}&addressdetails=1&limit=5`;
                const res = await fetch(url, {
                  headers: {
                    Accept: "application/json",
                    // Nominatim requires a valid User-Agent
                    "User-Agent":
                      "raut-estates/1.0 (contact: example@example.com)",
                  },
                });
                const data = await res.json();
                const opts = data.map((d) => ({
                  label: d.display_name,
                  lat: parseFloat(d.lat),
                  lng: parseFloat(d.lon),
                }));
                setLocOptions(opts);
              } catch (e) {
                console.error("Location search failed", e);
              } finally {
                setLocLoading(false);
              }
            }}
            onChange={(_e, newValue) => {
              if (typeof newValue === "string") {
                formik.setFieldValue("location", newValue);
                formik.setFieldValue("locationLat", null);
                formik.setFieldValue("locationLng", null);
              } else if (newValue && newValue.label) {
                formik.setFieldValue("location", newValue.label);
                formik.setFieldValue("locationLat", newValue.lat ?? null);
                formik.setFieldValue("locationLng", newValue.lng ?? null);
                setLocInput(newValue.label);
              } else {
                formik.setFieldValue("location", "");
                formik.setFieldValue("locationLat", null);
                formik.setFieldValue("locationLng", null);
              }
            }}
            renderInput={(params) => (
              <TextField
                {...params}
                fullWidth
                id="location"
                name="location"
                label="Location"
                onBlur={formik.handleBlur}
                error={
                  formik.touched.location && Boolean(formik.errors.location)
                }
                helperText={
                  (formik.touched.location && formik.errors.location) ||
                  (formik.values.locationLat && formik.values.locationLng
                    ? `Lat: ${formik.values.locationLat.toFixed(
                        5
                      )}, Lng: ${formik.values.locationLng.toFixed(5)}`
                    : "Type at least 3 characters to search")
                }
                margin="normal"
                variant="outlined"
                disabled={loading}
              />
            )}
          />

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
                : "Optional project description (max 500 characters)"
            }
            margin="normal"
            variant="outlined"
            multiline
            rows={4}
            disabled={loading}
          />

          <Box
            sx={{ mt: 4, display: "flex", justifyContent: "flex-end", gap: 2 }}
          >
            <Button
              variant="outlined"
              onClick={() => navigate("/projects")}
              disabled={loading}
            >
              Cancel
            </Button>
            <Button
              type="submit"
              variant="contained"
              color="primary"
              disabled={loading || !formik.isValid || !formik.dirty}
              startIcon={
                loading ? <CircularProgress size={20} /> : <SaveIcon />
              }
              sx={{ minWidth: 120 }}
            >
              {loading ? "Saving..." : "Save Project"}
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

export default CreateProject;
