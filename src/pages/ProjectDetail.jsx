import React, { useState, useEffect } from "react";
import { useParams, useNavigate, Link } from "react-router-dom";
import {
  Box,
  Button,
  Container,
  Typography,
  Paper,
  Divider,
  Chip,
  CircularProgress,
  Alert,
  useTheme,
  Grid,
  IconButton,
  Tooltip,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  TextField,
  MenuItem,
  Table,
  TableHead,
  TableRow,
  TableCell,
  TableBody,
} from "@mui/material";
import {
  ArrowBack as ArrowBackIcon,
  Edit as EditIcon,
  Delete as DeleteIcon,
  LocationOn as LocationIcon,
  CalendarToday as CalendarIcon,
  Person as PersonIcon,
} from "@mui/icons-material";
import { useAuth } from "../context/AuthContext";
import {
  getProjectById,
  deleteProject,
  listPlots,
  addPlot,
  updatePlotStatus,
  updatePlot,
  createHold,
  createBooking,
  updateBooking,
  cancelBooking,
  cancelBookingCallable,
  listBuildings,
  addBuilding,
  addWing,
  addFlat,
  listWings,
  listFlats,
  updateFlatStatus,
  createFlatHold,
  createFlatBooking,
  cancelFlatBooking,
  ensureUserDefaultCompany,
  DEFAULT_COMPANY_ID,
  resolveProjectId,
} from "../services/firestore";

const ProjectDetail = () => {
  const { projectId } = useParams();
  const { currentUser, isAdmin } = useAuth();
  const navigate = useNavigate();
  const theme = useTheme();
  const orgId = DEFAULT_COMPANY_ID;
  const [activeTab, setActiveTab] = useState(0);
  const [refreshTrigger, setRefreshTrigger] = useState(0);

  // Update active tab based on route
  useEffect(() => {
    const path = window.location.pathname;
    if (path.includes("/tasks")) {
      setActiveTab(1);
    } else if (path.includes("/documents")) {
      setActiveTab(2);
    } else if (path.includes("/upload")) {
      setActiveTab(3);
    } else {
      setActiveTab(0);
    }
  }, [projectId]);
  const [previewDocument, setPreviewDocument] = useState(null);

  useEffect(() => {
    let active = true;
    (async () => {
      if (!projectId) return;
      const resolved = await resolveProjectId(orgId, projectId);
      if (active && resolved && resolved !== projectId) {
        navigate(`/projects/${resolved}`, { replace: true });
      }
    })();
    return () => {
      active = false;
    };
  }, [orgId, projectId, navigate]);

  const [project, setProject] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [plots, setPlots] = useState([]);
  const [plotsLoading, setPlotsLoading] = useState(false);
  const [buildings, setBuildings] = useState([]);
  const [buildingsLoading, setBuildingsLoading] = useState(false);
  const [wings, setWings] = useState([]);
  const [wingsLoading, setWingsLoading] = useState(false);
  const [flats, setFlats] = useState([]);
  const [flatsLoading, setFlatsLoading] = useState(false);
  const [addOpen, setAddOpen] = useState(false);
  const [addBuildingOpen, setAddBuildingOpen] = useState(false);
  const [addWingOpen, setAddWingOpen] = useState(false);
  const [addFlatOpen, setAddFlatOpen] = useState(false);
  const [selectedBuilding, setSelectedBuilding] = useState(null);
  const [plotForm, setPlotForm] = useState({
    number: "",
    sizeSqft: "",
    priceBase: "",
    facing: "",
    dimensions: "",
    block: "",
    phase: "",
  });
  const [buildingForm, setBuildingForm] = useState({
    name: "",
    code: "",
    floors: "",
  });
  const [wingForm, setWingForm] = useState({ name: "", code: "", floors: "" });
  const [flatForm, setFlatForm] = useState({
    number: "",
    wing: "",
    floor: "",
    bhk: "",
    areaSqft: "",
    priceBase: "",
    facing: "",
  });

  const [bookingOpen, setBookingOpen] = useState(false);
  const [bookingMode, setBookingMode] = useState("Hold"); // Hold | Book
  const [bookingPlot, setBookingPlot] = useState(null);
  const [bookingForm, setBookingForm] = useState({ buyerName: "", amount: "" });

  const [editOpen, setEditOpen] = useState(false);
  const [editPlot, setEditPlot] = useState(null);
  const [editForm, setEditForm] = useState({
    number: "",
    sizeSqft: "",
    priceBase: "",
    facing: "",
    dimensions: "",
    block: "",
    phase: "",
  });

  useEffect(() => {
    const fetchProject = async () => {
      try {
        setLoading(true);
        const projectData = await getProjectById(orgId, projectId);

        // Check permission: owner or admin can view
        if (projectData.createdBy !== currentUser.uid && !isAdmin) {
          throw new Error("You do not have permission to view this project");
        }

        setProject(projectData);
      } catch (err) {
        console.error("Error fetching project:", err);
        setError(err.message || "Failed to load project");
      } finally {
        setLoading(false);
      }
    };

    if (projectId) {
      fetchProject();
    }
  }, [projectId, currentUser.uid]);

  useEffect(() => {
    const fetchPlots = async () => {
      if (!projectId) return;
      try {
        setPlotsLoading(true);
        const items = await listPlots(orgId, projectId);
        setPlots(items);
      } catch (e) {
        console.error("Error loading plots", e);
      } finally {
        setPlotsLoading(false);
      }
    };
    const fetchBuildings = async () => {
      if (!projectId) return;
      try {
        setBuildingsLoading(true);
        const items = await listBuildings(orgId, projectId);
        setBuildings(items);
      } catch (e) {
        console.error("Error loading buildings", e);
      } finally {
        setBuildingsLoading(false);
      }
    };
    fetchPlots();
    fetchBuildings();
  }, [orgId, projectId]);

  useEffect(() => {
    const loadDetails = async () => {
      if (!selectedBuilding) {
        setWings([]);
        setFlats([]);
        return;
      }
      try {
        setWingsLoading(true);
        const w = await listWings(orgId, projectId, selectedBuilding.id);
        setWings(w);
      } catch (e) {
        console.error("Error loading wings", e);
      } finally {
        setWingsLoading(false);
      }
      try {
        setFlatsLoading(true);
        const f = await listFlats(orgId, projectId, selectedBuilding.id);
        setFlats(f);
      } catch (e) {
        console.error("Error loading flats", e);
      } finally {
        setFlatsLoading(false);
      }
    };
    loadDetails();
  }, [orgId, projectId, selectedBuilding]);

  const handleTabChange = (event, newValue) => {
    setActiveTab(newValue);
  };

  const handleUploadComplete = () => {
    setRefreshTrigger((prev) => prev + 1);
  };

  const handlePreviewDocument = (document) => {
    setPreviewDocument(document);
  };
  const handleOpenAdd = () => setAddOpen(true);
  const handleCloseAdd = () => setAddOpen(false);
  const handleOpenAddBuilding = () => setAddBuildingOpen(true);
  const handleCloseAddBuilding = () => setAddBuildingOpen(false);
  const handleOpenAddWing = (b) => {
    setSelectedBuilding(b);
    setAddWingOpen(true);
  };
  const handleCloseAddWing = () => setAddWingOpen(false);
  const handleOpenAddFlat = (b) => {
    setSelectedBuilding(b);
    setAddFlatOpen(true);
  };
  const handleCloseAddFlat = () => setAddFlatOpen(false);

  const handlePlotChange = (e) => {
    const { name, value } = e.target;
    setPlotForm((p) => ({ ...p, [name]: value }));
  };

  const handleCreatePlot = async () => {
    try {
      if (!plotForm.number) return;
      await addPlot(orgId, projectId, {
        number: plotForm.number,
        sizeSqft: plotForm.sizeSqft ? Number(plotForm.sizeSqft) : null,
        priceBase: plotForm.priceBase ? Number(plotForm.priceBase) : null,
        facing: plotForm.facing || null,
        dimensions: plotForm.dimensions || null,
        block: plotForm.block || null,
        phase: plotForm.phase || null,
      });
      const items = await listPlots(orgId, projectId);
      setPlots(items);
      setAddOpen(false);
      setPlotForm({
        number: "",
        sizeSqft: "",
        priceBase: "",
        facing: "",
        dimensions: "",
        block: "",
        phase: "",
      });
    } catch (e) {
      console.error("Failed to add plot", e);
    }
  };

  const handleCreateBuilding = async () => {
    try {
      if (!buildingForm.name) return;
      await addBuilding(orgId, projectId, {
        name: buildingForm.name,
        code: buildingForm.code || null,
        floors: buildingForm.floors ? Number(buildingForm.floors) : null,
      });
      const items = await listBuildings(orgId, projectId);
      setBuildings(items);
      setAddBuildingOpen(false);
      setBuildingForm({ name: "", code: "", floors: "" });
    } catch (e) {
      console.error("Failed to add building", e);
    }
  };

  const handleCreateWing = async () => {
    try {
      if (!selectedBuilding || !wingForm.name) return;
      await addWing(orgId, projectId, selectedBuilding.id, {
        name: wingForm.name,
        code: wingForm.code || null,
        floors: wingForm.floors ? Number(wingForm.floors) : null,
      });
      setAddWingOpen(false);
      setWingForm({ name: "", code: "", floors: "" });
    } catch (e) {
      console.error("Failed to add wing", e);
    }
  };

  const handleCreateFlat = async () => {
    try {
      if (!selectedBuilding || !flatForm.number) return;
      await addFlat(orgId, projectId, selectedBuilding.id, {
        number: flatForm.number,
        wing: flatForm.wing || null,
        floor: flatForm.floor ? Number(flatForm.floor) : null,
        bhk: flatForm.bhk || null,
        areaSqft: flatForm.areaSqft ? Number(flatForm.areaSqft) : null,
        priceBase: flatForm.priceBase ? Number(flatForm.priceBase) : null,
        facing: flatForm.facing || null,
      });
      setAddFlatOpen(false);
      setFlatForm({
        number: "",
        wing: "",
        floor: "",
        bhk: "",
        areaSqft: "",
        priceBase: "",
        facing: "",
      });
    } catch (e) {
      console.error("Failed to add flat", e);
    }
  };

  const handleStatusChange = async (plotId, status) => {
    try {
      await updatePlotStatus(orgId, projectId, plotId, status);
      const items = await listPlots(orgId, projectId);
      setPlots(items);
    } catch (e) {
      console.error("Failed to update status", e);
    }
  };

  const handleFlatStatusChange = async (flatId, status) => {
    if (!selectedBuilding) return;
    try {
      await updateFlatStatus(
        orgId,
        projectId,
        selectedBuilding.id,
        flatId,
        status
      );
      const items = await listFlats(orgId, projectId, selectedBuilding.id);
      setFlats(items);
    } catch (e) {
      console.error("Failed to update flat status", e);
    }
  };

  const openBooking = (plot, mode) => {
    setBookingPlot(plot);
    setBookingMode(mode);
    setBookingForm({ buyerName: "", amount: "" });
    setBookingOpen(true);
  };

  const openFlatBooking = (flat, mode) => {
    setBookingPlot(null);
    // reuse booking dialog; track selection via selectedBuilding + flat
    setBookingMode(mode);
    setBookingForm({ buyerName: "", amount: "" });
    setBookingOpen(true);
    // store flat temporarily in state via selectedFlat-like pattern using selectedBuilding + temp var
    setEditPlot({ id: flat.id, __type: "flat" });
  };

  const handleBookingSubmit = async () => {
    try {
      if (bookingPlot && bookingPlot.id) {
        if (bookingMode === "Hold") {
          await createHold(orgId, projectId, bookingPlot.id, currentUser);
        } else if (bookingMode === "Book") {
          await createBooking(
            orgId,
            projectId,
            bookingPlot.id,
            {
              buyer: { name: bookingForm.buyerName || null },
              amount: bookingForm.amount ? Number(bookingForm.amount) : null,
              paymentPlanId: null,
            },
            currentUser
          );
        }
        const items = await listPlots(orgId, projectId);
        setPlots(items);
      } else if (selectedBuilding && editPlot && editPlot.__type === "flat") {
        const flatId = editPlot.id;
        if (bookingMode === "Hold") {
          await createFlatHold(
            orgId,
            projectId,
            selectedBuilding.id,
            flatId,
            currentUser
          );
        } else if (bookingMode === "Book") {
          await createFlatBooking(
            orgId,
            projectId,
            selectedBuilding.id,
            flatId,
            {
              buyer: { name: bookingForm.buyerName || null },
              amount: bookingForm.amount ? Number(bookingForm.amount) : null,
              paymentPlanId: null,
            },
            currentUser
          );
        }
        const f = await listFlats(orgId, projectId, selectedBuilding.id);
        setFlats(f);
      }
      setBookingOpen(false);
      setEditPlot(null);
    } catch (e) {
      console.error("Booking action failed", e);
    }
  };

  const handleCancelBooking = async (plot) => {
    try {
      if (!plot.bookingId) {
        await updatePlotStatus(orgId, projectId, plot.id, "Available");
      } else {
        await cancelBookingCallable(orgId, plot.bookingId, projectId, plot.id);
      }
      const items = await listPlots(orgId, projectId);
      setPlots(items);
    } catch (e) {
      console.error("Cancel booking failed", e);
    }
  };

  const handleCancelFlatBooking = async (flat) => {
    if (!selectedBuilding) return;
    try {
      if (!flat.bookingId) {
        await updateFlatStatus(
          orgId,
          projectId,
          selectedBuilding.id,
          flat.id,
          "Available"
        );
      } else {
        await cancelFlatBooking(
          orgId,
          flat.bookingId,
          projectId,
          selectedBuilding.id,
          flat.id
        );
      }
      const f = await listFlats(orgId, projectId, selectedBuilding.id);
      setFlats(f);
    } catch (e) {
      console.error("Cancel flat booking failed", e);
    }
  };

  const openEditPlot = (plot) => {
    setEditPlot(plot);
    setEditForm({
      number: plot.number || "",
      sizeSqft: plot.sizeSqft ?? "",
      priceBase: plot.priceBase ?? "",
      facing: plot.facing || "",
      dimensions: plot.dimensions || "",
      block: plot.block || "",
      phase: plot.phase || "",
    });
    setEditOpen(true);
  };

  const handleEditChange = (e) => {
    const { name, value } = e.target;
    setEditForm((p) => ({ ...p, [name]: value }));
  };

  const handleEditSubmit = async () => {
    if (!editPlot) return;
    try {
      await updatePlot(orgId, projectId, editPlot.id, {
        number: editForm.number,
        sizeSqft: editForm.sizeSqft === "" ? null : Number(editForm.sizeSqft),
        priceBase:
          editForm.priceBase === "" ? null : Number(editForm.priceBase),
        facing: editForm.facing || null,
        dimensions: editForm.dimensions || null,
        block: editForm.block || null,
        phase: editForm.phase || null,
      });
      const items = await listPlots(orgId, projectId);
      setPlots(items);
      setEditOpen(false);
      setEditPlot(null);
    } catch (e) {
      console.error("Update plot failed", e);
    }
  };

  const handleDelete = async () => {
    if (
      window.confirm(
        "Are you sure you want to delete this project? This action cannot be undone."
      )
    ) {
      try {
        await deleteProject(orgId, projectId);
        navigate("/projects", {
          state: {
            message: "Project deleted successfully",
            severity: "success",
          },
        });
      } catch (err) {
        console.error("Error deleting project:", err);
        setError("Failed to delete project. Please try again.");
      }
    }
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
          onClick={() => navigate("/projects")}
        >
          Back to Projects
        </Button>
      </Container>
    );
  }

  if (!project) {
    return (
      <Container maxWidth="md" sx={{ mt: 4 }}>
        <Alert severity="info" sx={{ mb: 3 }}>
          Project not found
        </Alert>
        <Button
          variant="outlined"
          startIcon={<ArrowBackIcon />}
          onClick={() => navigate("/projects")}
        >
          Back to Projects
        </Button>
      </Container>
    );
  }

  return (
    <Container maxWidth="lg" sx={{ mt: 4, mb: 6 }}>
      <Box
        sx={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          mb: 3,
        }}
      >
        <Button
          startIcon={<ArrowBackIcon />}
          onClick={() => navigate("/projects")}
          sx={{ mr: 2 }}
        >
          Back to Projects
        </Button>

        {isAdmin && (
          <Box>
            <Button
              variant="contained"
              color="primary"
              startIcon={<EditIcon />}
              onClick={() => navigate(`/projects/${projectId}/edit`)}
              sx={{ mr: 1 }}
            >
              Edit
            </Button>
            <Button
              variant="outlined"
              color="error"
              startIcon={<DeleteIcon />}
              onClick={handleDelete}
            >
              Delete
            </Button>
          </Box>
        )}
      </Box>

      <Paper elevation={2} sx={{ p: 4 }}>
        <Box sx={{ mb: 4 }}>
          <Box
            sx={{
              display: "flex",
              justifyContent: "space-between",
              alignItems: "flex-start",
              mb: 2,
            }}
          >
            <Typography component="h1" variant="h3" gutterBottom>
              {project.name}
            </Typography>
            <Chip
              label={project.status || "Active"}
              color={project.status === "Completed" ? "success" : "primary"}
              size="small"
              sx={{ ml: 2 }}
            />
          </Box>

          <Box sx={{ display: "flex", flexWrap: "wrap", gap: 2, mb: 3 }}>
            <Box
              sx={{
                display: "flex",
                alignItems: "center",
                color: "text.secondary",
              }}
            >
              <LocationIcon color="action" fontSize="small" sx={{ mr: 0.5 }} />
              <Typography variant="body2">
                {project.location || "No location specified"}
              </Typography>
            </Box>
            <Box
              sx={{
                display: "flex",
                alignItems: "center",
                color: "text.secondary",
              }}
            >
              <CalendarIcon color="action" fontSize="small" sx={{ mr: 0.5 }} />
              <Typography variant="body2">
                Created on{" "}
                {project.createdAt?.toLocaleDateString() || "Unknown date"}
              </Typography>
            </Box>
          </Box>

          <Divider sx={{ my: 3 }} />

          <Box sx={{ mb: 4 }}>
            <Typography variant="h6" gutterBottom>
              Description
            </Typography>
            <Typography variant="body1" sx={{ whiteSpace: "pre-line" }}>
              {project.description || "No description provided."}
            </Typography>
          </Box>

          <Divider sx={{ my: 3 }} />

          <Box sx={{ mb: 4 }}>
            <Typography variant="h5" gutterBottom>
              Project Documents
            </Typography>

            <Paper sx={{ mb: 3 }}>
              <Tabs
                value={activeTab}
                onChange={handleTabChange}
                indicatorColor="primary"
                textColor="primary"
                variant="scrollable"
                scrollButtons="auto"
              >
                <Tab label="Overview" />
                <Tab
                  label="Tasks"
                  component={RouterLink}
                  to={`/projects/${projectId}/tasks`}
                  onClick={(e) => {
                    e.preventDefault();
                    setActiveTab(1);
                    navigate(`/projects/${projectId}/tasks`);
                  }}
                />
                <Tab
                  label="Documents"
                  component={RouterLink}
                  to={`/projects/${projectId}/documents`}
                  onClick={(e) => {
                    e.preventDefault();
                    setActiveTab(2);
                    navigate(`/projects/${projectId}/documents`);
                  }}
                />
                <Tab label="Upload" />
              </Tabs>
            </Paper>

            {activeTab === 0 && (
              <DocumentList
                projectId={projectId}
                onDocumentSelect={handlePreviewDocument}
                refreshTrigger={refreshTrigger}
                onRefresh={() => setRefreshTrigger((prev) => prev + 1)}
              />
            )}

            {activeTab === 1 && (
              <Paper sx={{ p: 3 }}>
                <DocumentUploader
                  projectId={projectId}
                  onUpload={handleUploadComplete}
                />
              </Paper>
            )}

            <DocumentPreview
              open={!!previewDocument}
              onClose={() => setPreviewDocument(null)}
              documentId={previewDocument?.id}
            />
          </Box>

          <Box sx={{ mb: 4 }}>
            <Box
              sx={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                mb: 2,
              }}
            >
              <Typography variant="h6">Inventory - Plots</Typography>
              <Box sx={{ display: "flex", gap: 1 }}>
                {(isAdmin || project?.createdBy === currentUser?.uid) && (
                  <>
                    <Button variant="contained" onClick={handleOpenAdd}>
                      Add Plot
                    </Button>
                    <Button variant="outlined" onClick={handleOpenAddBuilding}>
                      Add Building
                    </Button>
                  </>
                )}
              </Box>
            </Box>

            <Paper variant="outlined" sx={{ p: 2, mb: 3 }}>
              {buildingsLoading ? (
                <Box sx={{ display: "flex", justifyContent: "center", py: 4 }}>
                  <CircularProgress size={24} />
                </Box>
              ) : buildings.length === 0 ? (
                <Typography color="text.secondary">
                  No buildings yet.
                </Typography>
              ) : (
                <Table size="small">
                  <TableHead>
                    <TableRow>
                      <TableCell>Building</TableCell>
                      <TableCell>Code</TableCell>
                      <TableCell>Floors</TableCell>
                      {(isAdmin || project?.createdBy === currentUser?.uid) && (
                        <TableCell align="right">Actions</TableCell>
                      )}
                    </TableRow>
                  </TableHead>
                  <TableBody>
                    {buildings.map((b) => (
                      <TableRow
                        key={b.id}
                        hover
                        selected={selectedBuilding?.id === b.id}
                        onClick={() => setSelectedBuilding(b)}
                        sx={{ cursor: "pointer" }}
                      >
                        <TableCell>{b.name}</TableCell>
                        <TableCell>{b.code || "-"}</TableCell>
                        <TableCell>{b.floors || "-"}</TableCell>
                        {(isAdmin ||
                          project?.createdBy === currentUser?.uid) && (
                          <TableCell align="right">
                            <Box
                              sx={{
                                display: "flex",
                                gap: 1,
                                justifyContent: "flex-end",
                              }}
                            >
                              <Button
                                size="small"
                                variant="outlined"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  handleOpenAddWing(b);
                                }}
                              >
                                Add Wing
                              </Button>
                              <Button
                                size="small"
                                variant="contained"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  handleOpenAddFlat(b);
                                }}
                              >
                                Add Flat
                              </Button>
                            </Box>
                          </TableCell>
                        )}
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              )}
            </Paper>

            {selectedBuilding && (
              <>
                <Typography variant="h6" sx={{ mt: 2, mb: 1 }}>
                  Wings in {selectedBuilding.name}
                </Typography>
                <Paper variant="outlined" sx={{ p: 2, mb: 3 }}>
                  {wingsLoading ? (
                    <Box
                      sx={{ display: "flex", justifyContent: "center", py: 4 }}
                    >
                      <CircularProgress size={24} />
                    </Box>
                  ) : wings.length === 0 ? (
                    <Typography color="text.secondary">
                      No wings yet.
                    </Typography>
                  ) : (
                    <Table size="small">
                      <TableHead>
                        <TableRow>
                          <TableCell>Name</TableCell>
                          <TableCell>Code</TableCell>
                          <TableCell>Floors</TableCell>
                        </TableRow>
                      </TableHead>
                      <TableBody>
                        {wings.map((w) => (
                          <TableRow key={w.id} hover>
                            <TableCell>{w.name}</TableCell>
                            <TableCell>{w.code || "-"}</TableCell>
                            <TableCell>{w.floors || "-"}</TableCell>
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                  )}
                </Paper>

                <Typography variant="h6" sx={{ mt: 2, mb: 1 }}>
                  Flats in {selectedBuilding.name}
                </Typography>
                <Paper variant="outlined" sx={{ p: 2 }}>
                  {flatsLoading ? (
                    <Box
                      sx={{ display: "flex", justifyContent: "center", py: 4 }}
                    >
                      <CircularProgress size={24} />
                    </Box>
                  ) : flats.length === 0 ? (
                    <Typography color="text.secondary">
                      No flats yet.
                    </Typography>
                  ) : (
                    <Table size="small">
                      <TableHead>
                        <TableRow>
                          <TableCell>No.</TableCell>
                          <TableCell>Wing</TableCell>
                          <TableCell>Floor</TableCell>
                          <TableCell>BHK</TableCell>
                          <TableCell>Area (sqft)</TableCell>
                          <TableCell>Price</TableCell>
                          <TableCell>Status</TableCell>
                          {isAdmin && (
                            <TableCell align="right">Actions</TableCell>
                          )}
                          {isAdmin && (
                            <TableCell align="right">Booking</TableCell>
                          )}
                        </TableRow>
                      </TableHead>
                      <TableBody>
                        {flats.map((f) => (
                          <TableRow key={f.id} hover>
                            <TableCell>{f.number}</TableCell>
                            <TableCell>{f.wing || "-"}</TableCell>
                            <TableCell>{f.floor ?? "-"}</TableCell>
                            <TableCell>{f.bhk || "-"}</TableCell>
                            <TableCell>{f.areaSqft || "-"}</TableCell>
                            <TableCell>
                              {f.priceBase
                                ? `₹${Number(f.priceBase).toLocaleString()}`
                                : "-"}
                            </TableCell>
                            <TableCell>
                              <Chip
                                size="small"
                                label={f.status || "Available"}
                                color={
                                  f.status === "Booked"
                                    ? "success"
                                    : f.status === "Hold"
                                    ? "warning"
                                    : f.status === "Sold"
                                    ? "default"
                                    : "primary"
                                }
                                sx={{ mr: f.status === "Hold" ? 1 : 0 }}
                              />
                              {f.status === "Hold" && f.holdExpiresAt && (
                                <Chip
                                  size="small"
                                  color="warning"
                                  variant="outlined"
                                  label={`${Math.max(
                                    0,
                                    Math.ceil(
                                      (new Date(f.holdExpiresAt).getTime() -
                                        Date.now()) /
                                        60000
                                    )
                                  )}m left`}
                                />
                              )}
                            </TableCell>
                            {isAdmin && (
                              <TableCell align="right">
                                <TextField
                                  select
                                  size="small"
                                  value={f.status || "Available"}
                                  onChange={(e) =>
                                    handleFlatStatusChange(f.id, e.target.value)
                                  }
                                  sx={{ minWidth: 140 }}
                                >
                                  {[
                                    "Available",
                                    "Hold",
                                    "Booked",
                                    "Sold",
                                    "Cancelled",
                                  ].map((s) => (
                                    <MenuItem key={s} value={s}>
                                      {s}
                                    </MenuItem>
                                  ))}
                                </TextField>
                              </TableCell>
                            )}
                            {isAdmin && (
                              <TableCell align="right">
                                {(!f.status || f.status === "Available") && (
                                  <Box
                                    sx={{
                                      display: "flex",
                                      gap: 1,
                                      justifyContent: "flex-end",
                                    }}
                                  >
                                    <Button
                                      size="small"
                                      variant="outlined"
                                      onClick={() => openFlatBooking(f, "Hold")}
                                    >
                                      Hold
                                    </Button>
                                    <Button
                                      size="small"
                                      variant="contained"
                                      onClick={() => openFlatBooking(f, "Book")}
                                    >
                                      Book
                                    </Button>
                                  </Box>
                                )}
                                {(f.status === "Hold" ||
                                  f.status === "Booked") && (
                                  <Box
                                    sx={{
                                      display: "flex",
                                      gap: 1,
                                      justifyContent: "flex-end",
                                    }}
                                  >
                                    {f.bookingId && (
                                      <Button
                                        size="small"
                                        component={Link}
                                        to={`/bookings/${f.bookingId}`}
                                        variant="text"
                                      >
                                        View
                                      </Button>
                                    )}
                                    <Button
                                      size="small"
                                      color="error"
                                      variant="outlined"
                                      onClick={() => handleCancelFlatBooking(f)}
                                    >
                                      Cancel
                                    </Button>
                                  </Box>
                                )}
                              </TableCell>
                            )}
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                  )}
                </Paper>
              </>
            )}

            <Paper variant="outlined" sx={{ p: 2 }}>
              {plotsLoading ? (
                <Box sx={{ display: "flex", justifyContent: "center", py: 4 }}>
                  <CircularProgress size={24} />
                </Box>
              ) : plots.length === 0 ? (
                <Typography color="text.secondary">No plots yet.</Typography>
              ) : (
                <Table size="small">
                  <TableHead>
                    <TableRow>
                      <TableCell>No.</TableCell>
                      <TableCell>Size (sqft)</TableCell>
                      <TableCell>Price</TableCell>
                      <TableCell>Facing</TableCell>
                      <TableCell>Dimensions</TableCell>
                      <TableCell>Status</TableCell>
                      {isAdmin && <TableCell align="right">Actions</TableCell>}
                      {isAdmin && <TableCell align="right">Booking</TableCell>}
                      {isAdmin && <TableCell align="right">Edit</TableCell>}
                    </TableRow>
                  </TableHead>
                  <TableBody>
                    {plots.map((p) => (
                      <TableRow key={p.id} hover>
                        <TableCell>{p.number}</TableCell>
                        <TableCell>{p.sizeSqft || "-"}</TableCell>
                        <TableCell>
                          {p.priceBase
                            ? `₹${p.priceBase.toLocaleString()}`
                            : "-"}
                        </TableCell>
                        <TableCell>{p.facing || "-"}</TableCell>
                        <TableCell>{p.dimensions || "-"}</TableCell>
                        <TableCell>
                          <Chip
                            size="small"
                            label={p.status || "Available"}
                            color={
                              p.status === "Booked"
                                ? "success"
                                : p.status === "Hold"
                                ? "warning"
                                : p.status === "Sold"
                                ? "default"
                                : "primary"
                            }
                            sx={{ mr: p.status === "Hold" ? 1 : 0 }}
                          />
                          {p.status === "Hold" && p.holdExpiresAt && (
                            <Chip
                              size="small"
                              color="warning"
                              variant="outlined"
                              label={`${Math.max(
                                0,
                                Math.ceil(
                                  (new Date(p.holdExpiresAt).getTime() -
                                    Date.now()) /
                                    60000
                                )
                              )}m left`}
                            />
                          )}
                        </TableCell>
                        {isAdmin && (
                          <TableCell align="right">
                            <TextField
                              select
                              size="small"
                              value={p.status || "Available"}
                              onChange={(e) =>
                                handleStatusChange(p.id, e.target.value)
                              }
                              sx={{ minWidth: 140 }}
                            >
                              {[
                                "Available",
                                "Hold",
                                "Booked",
                                "Sold",
                                "Cancelled",
                              ].map((s) => (
                                <MenuItem key={s} value={s}>
                                  {s}
                                </MenuItem>
                              ))}
                            </TextField>
                          </TableCell>
                        )}
                        {isAdmin && (
                          <TableCell align="right">
                            {(!p.status || p.status === "Available") && (
                              <Box
                                sx={{
                                  display: "flex",
                                  gap: 1,
                                  justifyContent: "flex-end",
                                }}
                              >
                                <Button
                                  size="small"
                                  variant="outlined"
                                  onClick={() => openBooking(p, "Hold")}
                                >
                                  Hold
                                </Button>
                                <Button
                                  size="small"
                                  variant="contained"
                                  onClick={() => openBooking(p, "Book")}
                                >
                                  Book
                                </Button>
                              </Box>
                            )}
                            {(p.status === "Hold" || p.status === "Booked") && (
                              <Box
                                sx={{
                                  display: "flex",
                                  gap: 1,
                                  justifyContent: "flex-end",
                                }}
                              >
                                {p.bookingId && (
                                  <Button
                                    size="small"
                                    component={Link}
                                    to={`/bookings/${p.bookingId}`}
                                    variant="text"
                                  >
                                    View
                                  </Button>
                                )}
                                <Button
                                  size="small"
                                  color="error"
                                  variant="outlined"
                                  onClick={() => handleCancelBooking(p)}
                                >
                                  Cancel
                                </Button>
                              </Box>
                            )}
                          </TableCell>
                        )}
                        {isAdmin && (
                          <TableCell align="right">
                            <Button
                              size="small"
                              onClick={() => openEditPlot(p)}
                            >
                              Edit
                            </Button>
                          </TableCell>
                        )}
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              )}
            </Paper>
          </Box>

          <Divider sx={{ my: 3 }} />

          <Box
            sx={{
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
            }}
          >
            <Box sx={{ display: "flex", alignItems: "center" }}>
              <PersonIcon color="action" sx={{ mr: 1 }} />
              <Typography variant="body2" color="text.secondary">
                Created by {project.createdByName || "Unknown user"}
              </Typography>
            </Box>
            <Typography variant="body2" color="text.secondary">
              Last updated: {project.updatedAt?.toLocaleString() || "Unknown"}
            </Typography>
          </Box>
        </Box>
      </Paper>

      <Dialog open={addOpen} onClose={handleCloseAdd} fullWidth maxWidth="sm">
        <DialogTitle>Add Plot</DialogTitle>
        <DialogContent dividers>
          <Box
            sx={{
              display: "grid",
              gridTemplateColumns: "1fr 1fr",
              gap: 2,
              mt: 1,
            }}
          >
            <TextField
              label="Number"
              name="number"
              value={plotForm.number}
              onChange={handlePlotChange}
              required
            />
            <TextField
              label="Size (sqft)"
              name="sizeSqft"
              value={plotForm.sizeSqft}
              onChange={handlePlotChange}
            />
            <TextField
              label="Price"
              name="priceBase"
              value={plotForm.priceBase}
              onChange={handlePlotChange}
            />
            <TextField
              select
              label="Facing"
              name="facing"
              value={plotForm.facing}
              onChange={handlePlotChange}
            >
              {[
                "North",
                "North-NorthEast",
                "North-East",
                "East-NorthEast",
                "East",
                "East-SouthEast",
                "South-East",
                "South-SouthEast",
                "South",
                "South-SouthWest",
                "South-West",
                "West-SouthWest",
                "West",
                "West-NorthWest",
                "North-West",
                "North-NorthWest",
              ].map((dir) => (
                <MenuItem key={dir} value={dir}>
                  {dir}
                </MenuItem>
              ))}
            </TextField>
            <TextField
              label="Dimensions"
              name="dimensions"
              value={plotForm.dimensions}
              onChange={handlePlotChange}
            />
            <TextField
              label="Phase"
              name="phase"
              value={plotForm.phase}
              onChange={handlePlotChange}
            />
            <TextField
              label="Block"
              name="block"
              value={plotForm.block}
              onChange={handlePlotChange}
            />
          </Box>
        </DialogContent>
        <DialogActions>
          <Button onClick={handleCloseAdd}>Cancel</Button>
          <Button variant="contained" onClick={handleCreatePlot}>
            Create
          </Button>
        </DialogActions>
      </Dialog>

      <Dialog
        open={addBuildingOpen}
        onClose={handleCloseAddBuilding}
        fullWidth
        maxWidth="sm"
      >
        <DialogTitle>Add Building</DialogTitle>
        <DialogContent dividers>
          <Box
            sx={{
              display: "grid",
              gridTemplateColumns: "1fr 1fr",
              gap: 2,
              mt: 1,
            }}
          >
            <TextField
              label="Name"
              value={buildingForm.name}
              onChange={(e) =>
                setBuildingForm({ ...buildingForm, name: e.target.value })
              }
              required
            />
            <TextField
              label="Code"
              value={buildingForm.code}
              onChange={(e) =>
                setBuildingForm({ ...buildingForm, code: e.target.value })
              }
            />
            <TextField
              label="Floors"
              type="number"
              value={buildingForm.floors}
              onChange={(e) =>
                setBuildingForm({ ...buildingForm, floors: e.target.value })
              }
            />
          </Box>
        </DialogContent>
        <DialogActions>
          <Button onClick={handleCloseAddBuilding}>Cancel</Button>
          <Button variant="contained" onClick={handleCreateBuilding}>
            Create
          </Button>
        </DialogActions>
      </Dialog>

      <Dialog
        open={addWingOpen}
        onClose={handleCloseAddWing}
        fullWidth
        maxWidth="sm"
      >
        <DialogTitle>
          Add Wing {selectedBuilding ? `for ${selectedBuilding.name}` : ""}
        </DialogTitle>
        <DialogContent dividers>
          <Box
            sx={{
              display: "grid",
              gridTemplateColumns: "1fr 1fr",
              gap: 2,
              mt: 1,
            }}
          >
            <TextField
              label="Name"
              value={wingForm.name}
              onChange={(e) =>
                setWingForm({ ...wingForm, name: e.target.value })
              }
              required
            />
            <TextField
              label="Code"
              value={wingForm.code}
              onChange={(e) =>
                setWingForm({ ...wingForm, code: e.target.value })
              }
            />
            <TextField
              label="Floors"
              type="number"
              value={wingForm.floors}
              onChange={(e) =>
                setWingForm({ ...wingForm, floors: e.target.value })
              }
            />
          </Box>
        </DialogContent>
        <DialogActions>
          <Button onClick={handleCloseAddWing}>Cancel</Button>
          <Button variant="contained" onClick={handleCreateWing}>
            Create
          </Button>
        </DialogActions>
      </Dialog>

      <Dialog
        open={addFlatOpen}
        onClose={handleCloseAddFlat}
        fullWidth
        maxWidth="sm"
      >
        <DialogTitle>
          Add Flat {selectedBuilding ? `in ${selectedBuilding.name}` : ""}
        </DialogTitle>
        <DialogContent dividers>
          <Box
            sx={{
              display: "grid",
              gridTemplateColumns: "1fr 1fr",
              gap: 2,
              mt: 1,
            }}
          >
            <TextField
              label="Flat Number"
              value={flatForm.number}
              onChange={(e) =>
                setFlatForm({ ...flatForm, number: e.target.value })
              }
              required
            />
            <TextField
              label="Wing"
              value={flatForm.wing}
              onChange={(e) =>
                setFlatForm({ ...flatForm, wing: e.target.value })
              }
            />
            <TextField
              label="Floor"
              type="number"
              value={flatForm.floor}
              onChange={(e) =>
                setFlatForm({ ...flatForm, floor: e.target.value })
              }
            />
            <TextField
              label="BHK"
              value={flatForm.bhk}
              onChange={(e) =>
                setFlatForm({ ...flatForm, bhk: e.target.value })
              }
            />
            <TextField
              label="Area (sqft)"
              type="number"
              value={flatForm.areaSqft}
              onChange={(e) =>
                setFlatForm({ ...flatForm, areaSqft: e.target.value })
              }
            />
            <TextField
              label="Price"
              type="number"
              value={flatForm.priceBase}
              onChange={(e) =>
                setFlatForm({ ...flatForm, priceBase: e.target.value })
              }
            />
          </Box>
        </DialogContent>
        <DialogActions>
          <Button onClick={handleCloseAddFlat}>Cancel</Button>
          <Button variant="contained" onClick={handleCreateFlat}>
            Create
          </Button>
        </DialogActions>
      </Dialog>

      <Dialog
        open={bookingOpen}
        onClose={() => setBookingOpen(false)}
        fullWidth
        maxWidth="sm"
      >
        <DialogTitle>
          {bookingMode === "Hold" ? "Hold Plot" : "Book Plot"}
        </DialogTitle>
        <DialogContent dividers>
          <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
            Plot: {bookingPlot?.number}{" "}
            {bookingPlot?.phase ? `(Phase ${bookingPlot.phase})` : ""}{" "}
            {bookingPlot?.block ? `- Block ${bookingPlot.block}` : ""}
          </Typography>
          <Box sx={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 2 }}>
            <TextField
              label="Buyer Name"
              value={bookingForm.buyerName}
              onChange={(e) =>
                setBookingForm({ ...bookingForm, buyerName: e.target.value })
              }
            />
            <TextField
              label="Amount"
              type="number"
              value={bookingForm.amount}
              onChange={(e) =>
                setBookingForm({ ...bookingForm, amount: e.target.value })
              }
            />
          </Box>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setBookingOpen(false)}>Close</Button>
          <Button variant="contained" onClick={handleBookingSubmit}>
            {bookingMode === "Hold" ? "Confirm Hold" : "Confirm Booking"}
          </Button>
        </DialogActions>
      </Dialog>

      <Dialog
        open={editOpen}
        onClose={() => setEditOpen(false)}
        fullWidth
        maxWidth="sm"
      >
        <DialogTitle>Edit Plot</DialogTitle>
        <DialogContent dividers>
          <Box
            sx={{
              display: "grid",
              gridTemplateColumns: "1fr 1fr",
              gap: 2,
              mt: 1,
            }}
          >
            <TextField
              label="Number"
              name="number"
              value={editForm.number}
              onChange={handleEditChange}
            />
            <TextField
              label="Size (sqft)"
              name="sizeSqft"
              value={editForm.sizeSqft}
              onChange={handleEditChange}
            />
            <TextField
              label="Price"
              name="priceBase"
              value={editForm.priceBase}
              onChange={handleEditChange}
            />
            <TextField
              select
              label="Facing"
              name="facing"
              value={editForm.facing}
              onChange={handleEditChange}
            >
              {[
                "N",
                "NNE",
                "NE",
                "ENE",
                "E",
                "ESE",
                "SE",
                "SSE",
                "S",
                "SSW",
                "SW",
                "WSW",
                "W",
                "WNW",
                "NW",
                "NNW",
              ].map((dir) => (
                <MenuItem key={dir} value={dir}>
                  {dir}
                </MenuItem>
              ))}
            </TextField>
            <TextField
              label="Dimensions"
              name="dimensions"
              value={editForm.dimensions}
              onChange={handleEditChange}
            />
            <TextField
              label="Phase"
              name="phase"
              value={editForm.phase}
              onChange={handleEditChange}
            />
            <TextField
              label="Block"
              name="block"
              value={editForm.block}
              onChange={handleEditChange}
            />
          </Box>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setEditOpen(false)}>Cancel</Button>
          <Button variant="contained" onClick={handleEditSubmit}>
            Save
          </Button>
        </DialogActions>
      </Dialog>
    </Container>
  );
};

export default ProjectDetail;
