import React, { useState, useEffect, useCallback, useMemo } from "react";
import { useParams, useNavigate } from "react-router-dom";
import {
  Container,
  Typography,
  Button,
  Box,
  Paper,
  Tabs,
  Tab,
  Chip,
  IconButton,
  Tooltip,
  Snackbar,
  Alert,
  CircularProgress,
  Menu,
  MenuItem,
  ListItemIcon,
  ListItemText,
  Divider,
  useMediaQuery,
  useTheme,
  Grid,
  TextField,
  InputAdornment,
  FormControl,
  InputLabel,
  Select,
  Autocomplete,
  Checkbox,
  FormControlLabel,
  FormGroup,
  Badge,
  Drawer,
  List,
  ListItem,
  ListItemButton,
  ListItemSecondaryAction,
  Switch,
  Collapse,
  alpha,
} from "@mui/material";
import {
  Add as AddIcon,
  FilterList as FilterListIcon,
  Clear as ClearIcon,
  Sort as SortIcon,
  MoreVert as MoreVertIcon,
  ArrowUpward as ArrowUpwardIcon,
  ArrowDownward as ArrowDownwardIcon,
  Check as CheckIcon,
  Search as SearchIcon,
  Label as LabelIcon,
  Category as CategoryIcon,
  Person as PersonIcon,
  FilterAlt as FilterAltIcon,
  FilterAltOff as FilterAltOffIcon,
  Close as CloseIcon,
  ExpandLess as ExpandLessIcon,
  ExpandMore as ExpandMoreIcon,
  CheckBox as CheckBoxIcon,
  CheckBoxOutlineBlank as CheckBoxOutlineBlankIcon,
} from "@mui/icons-material";
import {
  format,
  isBefore,
  isAfter,
  isToday,
  isTomorrow,
  isThisWeek,
  isThisMonth,
} from "date-fns";
import { useAuth } from "../context/AuthContext";
import { getProjectById, getProjectMembers } from "../services/projectService";
import {
  createTask,
  updateTask,
  deleteTask,
  getTasksByProject,
  TASK_STATUS,
  TASK_PRIORITY,
  TASK_CATEGORIES,
  TASK_TAGS,
  addTaskComment,
  updateTaskComment,
  deleteTaskComment,
} from "../services/taskService";
import TaskList from "../components/tasks/TaskList";
import TaskForm from "../components/tasks/TaskForm";

const ProjectTasks = () => {
  const { projectId } = useParams();
  const { currentUser, currentCompany } = useAuth();
  const navigate = useNavigate();

  const [tasks, setTasks] = useState([]);
  const [filteredTasks, setFilteredTasks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [activeTab, setActiveTab] = useState(0);
  const [showTaskForm, setShowTaskForm] = useState(false);
  const [editingTask, setEditingTask] = useState(null);
  const [snackbar, setSnackbar] = useState({
    open: false,
    message: "",
    severity: "success",
  });
  const [members, setMembers] = useState([]);
  const [filterOptions, setFilterOptions] = useState({
    categories: [],
    tags: [],
    priorities: [],
    assignees: [],
  });
  const [filters, setFilters] = useState({
    categories: [],
    tags: [],
    priorities: [],
    assignedTo: [],
    dueDate: null,
    status: [],
    createdBy: [],
    dateRange: {
      startDate: null,
      endDate: null,
    },
    updatedAfter: null,
    completed: null, // true/false/null for all
  });
  const [searchQuery, setSearchQuery] = useState("");
  const [expandedFilter, setExpandedFilter] = useState("");
  const [sortBy, setSortBy] = useState("dueDate");
  const [sortOrder, setSortOrder] = useState("asc");
  const [anchorEl, setAnchorEl] = useState(null);

  // Fetch tasks for the project
  const fetchTasks = useCallback(async () => {
    try {
      setLoading(true);
      const tasksData = await getTasksByProject(projectId);

      // Enrich task data with member information
      const enrichedTasks = tasksData.map((task) => {
        const assignedToMember = members.find((m) => m.id === task.assignedTo);
        return {
          ...task,
          assignedToName: assignedToMember?.displayName || task.assignedToName,
          assignedToPhoto: assignedToMember?.photoURL || task.assignedToPhoto,
          assignedToRole: assignedToMember?.role || task.assignedToRole,
        };
      });

      setTasks(enrichedTasks);
    } catch (err) {
      console.error("Error fetching tasks:", err);
      setError("Failed to load tasks");
    } finally {
      setLoading(false);
    }
  }, [projectId, members]);

  // Fetch project members
  const fetchProjectMembers = useCallback(async () => {
    try {
      const membersData = await getProjectMembers(projectId);
      setMembers(membersData);
    } catch (err) {
      console.error("Error fetching project members:", err);
    }
  }, [projectId]);

  // Initial data load
  useEffect(() => {
    fetchTasks();
    fetchProjectMembers();
  }, [fetchTasks, fetchProjectMembers]);

  // Filter tasks based on tab and filters
  useEffect(() => {
    let result = [...tasks];

    // Get tasks count for each status
    const getTaskCount = (status) => {
      return tasks.filter((task) => task.status === status).length;
    };

    // Get filtered tasks count for each status
    const getFilteredTaskCount = (status) => {
      return sortedTasks.filter((task) => task.status === status).length;
    };

    // Apply status filter (combining tab and filter status)
    if (filters.status.length > 0) {
      result = result.filter((task) => filters.status.includes(task.status));
    } else {
      // Fall back to tab-based filtering if no status filter is set
      const statusMap = [
        TASK_STATUS.TODO,
        TASK_STATUS.IN_PROGRESS,
        TASK_STATUS.DONE,
      ];
      const status = statusMap[activeTab];
      result = result.filter((task) => task.status === status);
    }

    // Apply category filter
    if (filters.categories.length > 0) {
      result = result.filter(
        (task) => task.category && filters.categories.includes(task.category)
      );
    }

    if (filters.tags.length > 0) {
      result = result.filter((task) =>
        task.tags.some((tag) => filters.tags.includes(tag))
      );
    }

    if (filters.priorities.length > 0) {
      result = result.filter((task) =>
        filters.priorities.includes(task.priority)
      );
    }

    if (filters.assignedTo.length > 0) {
      result = result.filter((task) =>
        filters.assignedTo.includes(task.assignedTo)
      );
    }

    // Apply date filters
    if (filters.dueDate) {
      if (filters.dueDate === "today") {
        result = result.filter(
          (task) => task.dueDate && isToday(new Date(task.dueDate))
        );
      } else if (filters.dueDate === "tomorrow") {
        result = result.filter(
          (task) => task.dueDate && isTomorrow(new Date(task.dueDate))
        );
      } else if (filters.dueDate === "this_week") {
        result = result.filter(
          (task) => task.dueDate && isThisWeek(new Date(task.dueDate))
        );
      } else if (filters.dueDate === "this_month") {
        result = result.filter(
          (task) => task.dueDate && isThisMonth(new Date(task.dueDate))
        );
      } else if (filters.dueDate === "overdue") {
        result = result.filter(
          (task) => task.dueDate && isBefore(new Date(task.dueDate), new Date())
        );
      } else if (filters.dueDate === "no_date") {
        result = result.filter((task) => !task.dueDate);
      } else {
        result = result.filter(
          (task) =>
            task.dueDate &&
            format(new Date(task.dueDate), "yyyy-MM-dd") === filters.dueDate
        );
      }
    }

    // Apply date range filter
    if (filters.dateRange.startDate || filters.dateRange.endDate) {
      result = result.filter((task) => {
        const taskDate = task.dueDate ? new Date(task.dueDate) : null;
        if (!taskDate) return false;

        const startDate = filters.dateRange.startDate
          ? new Date(filters.dateRange.startDate)
          : null;
        const endDate = filters.dateRange.endDate
          ? new Date(filters.dateRange.endDate)
          : null;

        if (startDate && isBefore(taskDate, startDate)) return false;
        if (endDate && isAfter(taskDate, endDate)) return false;
        return true;
      });
    }

    // Apply updated after filter
    if (filters.updatedAfter) {
      const updatedAfterDate = new Date(filters.updatedAfter);
      result = result.filter(
        (task) => task.updatedAt && new Date(task.updatedAt) >= updatedAfterDate
      );
    }

    // Apply completion status filter
    if (filters.completed !== null) {
      result = result.filter(
        (task) =>
          (filters.completed && task.status === TASK_STATUS.DONE) ||
          (!filters.completed && task.status !== TASK_STATUS.DONE)
      );
    }

    // Apply created by filter
    if (filters.createdBy.length > 0) {
      result = result.filter(
        (task) => task.createdBy && filters.createdBy.includes(task.createdBy)
      );
    }

    // Apply search query
    if (searchQuery.trim() !== "") {
      const searchLower = searchQuery.toLowerCase();
      result = result.filter((task) => {
        // Search in title and description
        if (
          task.title.toLowerCase().includes(searchLower) ||
          (task.description &&
            task.description.toLowerCase().includes(searchLower))
        ) {
          return true;
        }

        // Search in comments
        if (task.comments) {
          const matchingComment = task.comments.some(
            (comment) =>
              comment.text && comment.text.toLowerCase().includes(searchLower)
          );
          if (matchingComment) return true;
        }

        // Search in assignee name
        if (
          task.assignedToName &&
          task.assignedToName.toLowerCase().includes(searchLower)
        ) {
          return true;
        }

        return false;
      });
    }

    setFilteredTasks(result);
  }, [tasks, activeTab, filters, searchQuery]);

  // Sort tasks
  const sortedTasks = useMemo(() => {
    if (!tasks.length) return [];

    if (sortBy === "dueDate") {
      return tasks.sort((a, b) => {
        if (!a.dueDate) return 1;
        if (!b.dueDate) return -1;
        return sortOrder === "asc"
          ? new Date(a.dueDate) - new Date(b.dueDate)
          : new Date(b.dueDate) - new Date(a.dueDate);
      });
    }

    if (sortBy === "priority") {
      return tasks.sort((a, b) => {
        const priorityOrder = Object.values(TASK_PRIORITY);
        return sortOrder === "asc"
          ? priorityOrder.indexOf(a.priority) -
              priorityOrder.indexOf(b.priority)
          : priorityOrder.indexOf(b.priority) -
              priorityOrder.indexOf(a.priority);
      });
    }

    if (sortBy === "title") {
      return tasks.sort((a, b) => {
        return sortOrder === "asc"
          ? a.title.localeCompare(b.title)
          : b.title.localeCompare(a.title);
      });
    }

    if (sortBy === "createdAt") {
      return tasks.sort((a, b) => {
        return sortOrder === "asc"
          ? new Date(a.createdAt) - new Date(b.createdAt)
          : new Date(b.createdAt) - new Date(a.createdAt);
      });
    }

    if (sortBy === "updatedAt") {
      return tasks.sort((a, b) => {
        return sortOrder === "asc"
          ? new Date(a.updatedAt) - new Date(b.updatedAt)
          : new Date(b.updatedAt) - new Date(a.updatedAt);
      });
    }

    return tasks;
  }, [tasks, sortBy, sortOrder]);

  const handleOpenTaskForm = (task = null) => {
    setEditingTask(task);
    setShowTaskForm(true);
  };

  const handleCloseTaskForm = () => {
    setShowTaskForm(false);
    setEditingTask(null);
  };

  const handleSaveTask = async (taskData) => {
    try {
      setLoading(true);

      const taskToSave = {
        ...taskData,
        updatedAt: new Date().toISOString(),
      };

      if (editingTask) {
        await updateTask(projectId, editingTask.id, taskToSave);
        showSnackbar("Task updated successfully", "success");
      } else {
        await createTask(projectId, {
          ...taskToSave,
          createdBy: currentUser.uid,
          createdAt: new Date().toISOString(),
          status: TASK_STATUS.TODO, // Default status for new tasks
        });
        showSnackbar("Task created successfully", "success");
      }

      await fetchTasks();
      handleCloseTaskForm();
    } catch (err) {
      console.error("Error saving task:", err);
      showSnackbar(
        `Failed to ${editingTask ? "update" : "create"} task: ${err.message}`,
        "error"
      );
    } finally {
      setLoading(false);
    }
  };

  const handleDeleteTask = async (taskId) => {
    if (window.confirm("Are you sure you want to delete this task?")) {
      try {
        setLoading(true);
        await deleteTask(projectId, taskId);
        await fetchTasks();
        showSnackbar("Task deleted successfully", "success");
      } catch (err) {
        console.error("Error deleting task:", err);
        showSnackbar(`Failed to delete task: ${err.message}`, "error");
      } finally {
        setLoading(false);
      }
    }
  };

  const handleStatusChange = async (taskId, newStatus) => {
    try {
      setLoading(true);
      await updateTask(projectId, taskId, {
        status: newStatus,
        updatedAt: new Date().toISOString(),
      });
      await fetchTasks();
    } catch (err) {
      console.error("Error updating task status:", err);
      showSnackbar(`Failed to update task status: ${err.message}`, "error");
    } finally {
      setLoading(false);
    }
  };

  const handleAddComment = async (taskId, comment) => {
    try {
      setLoading(true);
      await addTaskComment(projectId, taskId, {
        ...comment,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      });
      await fetchTasks();
    } catch (err) {
      console.error("Error adding comment:", err);
      showSnackbar("Failed to add comment", "error");
    } finally {
      setLoading(false);
    }
  };

  const handleUpdateComment = async (taskId, commentId, text) => {
    try {
      setLoading(true);
      await updateTaskComment(projectId, taskId, commentId, {
        text,
        updatedAt: new Date().toISOString(),
      });
      await fetchTasks();
      showSnackbar("Comment updated", "success");
    } catch (err) {
      console.error("Error updating comment:", err);
      showSnackbar("Failed to update comment", "error");
    } finally {
      setLoading(false);
    }
  };

  const handleDeleteComment = async (taskId, commentId) => {
    if (window.confirm("Are you sure you want to delete this comment?")) {
      try {
        setLoading(true);
        await deleteTaskComment(projectId, taskId, commentId);
        await fetchTasks();
        showSnackbar("Comment deleted", "success");
      } catch (err) {
        console.error("Error deleting comment:", err);
        showSnackbar("Failed to delete comment", "error");
      } finally {
        setLoading(false);
      }
    }
  };

  const handleSort = (field) => {
    if (sortBy === field) {
      setSortOrder(sortOrder === "asc" ? "desc" : "asc");
    } else {
      setSortBy(field);
      setSortOrder("asc");
    }
  };

  const handleFilterChange = (filterName, value) => {
    setFilters((prev) => ({
      ...prev,
      [filterName]: value,
    }));
  };

  const clearFilters = () => {
    setFilters({
      categories: [],
      tags: [],
      priorities: [],
      assignedTo: [],
      dueDate: null,
      status: [],
      createdBy: [],
      dateRange: {
        startDate: null,
        endDate: null,
      },
      updatedAfter: null,
      completed: null,
    });
    setSearchQuery("");
  };

  const hasActiveFilters = () => {
    return (
      filters.categories.length > 0 ||
      filters.tags.length > 0 ||
      filters.priorities.length > 0 ||
      filters.assignedTo.length > 0 ||
      filters.status.length > 0 ||
      filters.createdBy.length > 0 ||
      filters.dueDate !== null ||
      filters.dateRange.startDate !== null ||
      filters.dateRange.endDate !== null ||
      filters.updatedAfter !== null ||
      filters.completed !== null ||
      searchQuery.trim() !== ""
    );
  };

  const toggleFilterSection = (filterName) => {
    setExpandedFilter(expandedFilter === filterName ? "" : filterName);
  };

  const handleMenuClick = (event) => {
    setAnchorEl(event.currentTarget);
  };

  const handleMenuClose = () => {
    setAnchorEl(null);
  };

  const showSnackbar = (message, severity = "info") => {
    setSnackbar({
      open: true,
      message,
      severity,
    });
  };

  return (
    <Container maxWidth="xl" sx={{ mt: 4, mb: 4, position: "relative" }}>
      <Box
        sx={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          mb: 3,
          flexWrap: "wrap",
          gap: 2,
        }}
      >
        <Typography variant="h4" sx={{ mb: { xs: 1, sm: 0 } }}>
          Project Tasks
        </Typography>
        <Box sx={{ display: "flex", gap: 1, flexWrap: "wrap" }}>
          <Button
            variant="contained"
            color="primary"
            startIcon={<AddIcon />}
            onClick={() => handleOpenTaskForm()}
            sx={{ whiteSpace: "nowrap" }}
          >
            New Task
          </Button>

          <Button
            variant={expandedFilter ? "contained" : "outlined"}
            color="primary"
            startIcon={
              expandedFilter ? <FilterAltOffIcon /> : <FilterAltIcon />
            }
            onClick={() => toggleFilterSection("filters")}
            sx={{ whiteSpace: "nowrap" }}
          >
            {expandedFilter ? "Hide Filters" : "Filters"}
            {hasActiveFilters() && (
              <Box
                component="span"
                sx={{
                  ml: 1,
                  width: 20,
                  height: 20,
                  borderRadius: "50%",
                  backgroundColor: "primary.contrastText",
                  color: "primary.main",
                  display: "inline-flex",
                  alignItems: "center",
                  justifyContent: "center",
                  fontSize: "0.75rem",
                  fontWeight: "bold",
                }}
              >
                {[
                  filters.categories.length,
                  filters.tags.length,
                  filters.priorities.length,
                  filters.assignedTo.length,
                  filters.dueDate ? 1 : 0,
                  searchQuery ? 1 : 0,
                ].reduce((a, b) => a + b, 0)}
              </Box>
            )}
          </Button>

          <Tooltip title="Sort options">
            <Button
              variant="outlined"
              startIcon={<SortIcon />}
              onClick={handleMenuClick}
              sx={{ minWidth: "auto" }}
            >
              {sortOrder === "asc" ? (
                <ArrowUpwardIcon fontSize="small" />
              ) : (
                <ArrowDownwardIcon fontSize="small" />
              )}
            </Button>
          </Tooltip>

          <Menu
            anchorEl={anchorEl}
            open={Boolean(anchorEl)}
            onClose={handleMenuClose}
            anchorOrigin={{
              vertical: "bottom",
              horizontal: "right",
            }}
            transformOrigin={{
              vertical: "top",
              horizontal: "right",
            }}
          >
            <MenuItem
              dense
              selected={sortBy === "dueDate"}
              onClick={() => {
                handleSort("dueDate");
                handleMenuClose();
              }}
            >
              <ListItemIcon>
                {sortBy === "dueDate" &&
                  (sortOrder === "asc" ? (
                    <ArrowUpwardIcon fontSize="small" color="primary" />
                  ) : (
                    <ArrowDownwardIcon fontSize="small" color="primary" />
                  ))}
              </ListItemIcon>
              <ListItemText>Due Date</ListItemText>
            </MenuItem>

            <MenuItem
              dense
              selected={sortBy === "priority"}
              onClick={() => {
                handleSort("priority");
                handleMenuClose();
              }}
            >
              <ListItemIcon>
                {sortBy === "priority" &&
                  (sortOrder === "asc" ? (
                    <ArrowUpwardIcon fontSize="small" color="primary" />
                  ) : (
                    <ArrowDownwardIcon fontSize="small" color="primary" />
                  ))}
              </ListItemIcon>
              <ListItemText>Priority</ListItemText>
            </MenuItem>

            <MenuItem
              dense
              selected={sortBy === "title"}
              onClick={() => {
                handleSort("title");
                handleMenuClose();
              }}
            >
              <ListItemIcon>
                {sortBy === "title" &&
                  (sortOrder === "asc" ? (
                    <ArrowUpwardIcon fontSize="small" color="primary" />
                  ) : (
                    <ArrowDownwardIcon fontSize="small" color="primary" />
                  ))}
              </ListItemIcon>
              <ListItemText>Title</ListItemText>
            </MenuItem>

            <MenuItem
              dense
              selected={sortBy === "createdAt"}
              onClick={() => {
                handleSort("createdAt");
                handleMenuClose();
              }}
            >
              <ListItemIcon>
                {sortBy === "createdAt" &&
                  (sortOrder === "asc" ? (
                    <ArrowUpwardIcon fontSize="small" color="primary" />
                  ) : (
                    <ArrowDownwardIcon fontSize="small" color="primary" />
                  ))}
              </ListItemIcon>
              <ListItemText>Creation Date</ListItemText>
            </MenuItem>

            <MenuItem
              dense
              selected={sortBy === "updatedAt"}
              onClick={() => {
                handleSort("updatedAt");
                handleMenuClose();
              }}
            >
              <ListItemIcon>
                {sortBy === "updatedAt" &&
                  (sortOrder === "asc" ? (
                    <ArrowUpwardIcon fontSize="small" color="primary" />
                  ) : (
                    <ArrowDownwardIcon fontSize="small" color="primary" />
                  ))}
              </ListItemIcon>
              <ListItemText>Last Updated</ListItemText>
            </MenuItem>
          </Menu>
        </Box>
      </Box>

      {/* Filters Panel */}
      <Collapse in={expandedFilter === "filters"} timeout="auto" unmountOnExit>
        <Paper
          elevation={2}
          sx={{
            mb: 3,
            p: 2,
            border: `1px solid ${theme.palette.divider}`,
            borderRadius: 1,
          }}
        >
          <Box
            sx={{
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              mb: 2,
            }}
          >
            <Typography variant="subtitle1" sx={{ fontWeight: 500 }}>
              Filter Tasks
            </Typography>
            <Box>
              <Button
                size="small"
                onClick={clearFilters}
                disabled={!hasActiveFilters()}
                startIcon={<ClearIcon />}
                sx={{ mr: 1 }}
              >
                Clear All
              </Button>
              <IconButton
                size="small"
                onClick={() => toggleFilterSection("")}
                sx={{ ml: "auto" }}
              >
                <CloseIcon />
              </IconButton>
            </Box>
          </Box>

          <Grid container spacing={2}>
            {/* Search */}
            <Grid item xs={12} md={6} lg={4}>
              <TextField
                fullWidth
                size="small"
                label="Search tasks"
                variant="outlined"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                InputProps={{
                  startAdornment: (
                    <InputAdornment position="start">
                      <SearchIcon color="action" />
                    </InputAdornment>
                  ),
                  endAdornment: searchQuery && (
                    <InputAdornment position="end">
                      <IconButton
                        size="small"
                        onClick={() => setSearchQuery("")}
                        edge="end"
                      >
                        <ClearIcon fontSize="small" />
                      </IconButton>
                    </InputAdornment>
                  ),
                }}
              />
            </Grid>

            {/* Categories Filter */}
            <Grid item xs={12} md={6} lg={4}>
              <Paper
                variant="outlined"
                sx={{
                  borderRadius: 1,
                  overflow: "hidden",
                  borderColor:
                    expandedFilter === "categories"
                      ? "primary.main"
                      : "divider",
                }}
              >
                <ListItemButton
                  onClick={() => toggleFilterSection("categories")}
                  sx={{
                    bgcolor:
                      expandedFilter === "categories"
                        ? "action.hover"
                        : "transparent",
                    "&:hover": { bgcolor: "action.hover" },
                  }}
                >
                  <ListItemIcon>
                    <CategoryIcon
                      color={
                        filters.categories.length > 0 ? "primary" : "action"
                      }
                    />
                  </ListItemIcon>
                  <ListItemText
                    primary="Categories"
                    primaryTypographyProps={{
                      fontWeight:
                        filters.categories.length > 0 ? 600 : "normal",
                      color:
                        filters.categories.length > 0
                          ? "primary"
                          : "text.primary",
                    }}
                  />
                  {expandedFilter === "categories" ? (
                    <ExpandLessIcon />
                  ) : (
                    <ExpandMoreIcon />
                  )}
                  {filters.categories.length > 0 && (
                    <Chip
                      label={filters.categories.length}
                      size="small"
                      color="primary"
                      sx={{ ml: 1 }}
                    />
                  )}
                </ListItemButton>

                <Collapse
                  in={expandedFilter === "categories"}
                  timeout="auto"
                  unmountOnExit
                >
                  <Box sx={{ p: 2, pt: 1 }}>
                    <FormGroup>
                      {Object.entries(TASK_CATEGORIES).map(([key, value]) => {
                        const label = key
                          .split("_")
                          .map(
                            (word) =>
                              word.charAt(0) + word.slice(1).toLowerCase()
                          )
                          .join(" ");

                        return (
                          <FormControlLabel
                            key={key}
                            control={
                              <Checkbox
                                checked={filters.categories.includes(value)}
                                onChange={(e) => {
                                  const newCategories = e.target.checked
                                    ? [...filters.categories, value]
                                    : filters.categories.filter(
                                        (cat) => cat !== value
                                      );
                                  handleFilterChange(
                                    "categories",
                                    newCategories
                                  );
                                }}
                                color="primary"
                                size="small"
                                icon={
                                  <CheckBoxOutlineBlankIcon fontSize="small" />
                                }
                                checkedIcon={<CheckBoxIcon fontSize="small" />}
                              />
                            }
                            label={label}
                            sx={{
                              "& .MuiFormControlLabel-label": {
                                fontSize: "0.875rem",
                                color: filters.categories.includes(value)
                                  ? "primary.main"
                                  : "text.primary",
                                fontWeight: filters.categories.includes(value)
                                  ? 500
                                  : "normal",
                              },
                              mb: 0.5,
                              "&:hover": {
                                bgcolor: "action.hover",
                                borderRadius: 1,
                              },
                              px: 1,
                              mx: -1,
                            }}
                          />
                        );
                      })}
                    </FormGroup>

                    {filters.categories.length > 0 && (
                      <Box sx={{ mt: 1, textAlign: "right" }}>
                        <Button
                          size="small"
                          onClick={() => handleFilterChange("categories", [])}
                          startIcon={<ClearIcon fontSize="small" />}
                        >
                          Clear
                        </Button>
                      </Box>
                    )}
                  </Box>
                </Collapse>
              </Paper>
            </Grid>

            {/* Tags Filter */}
            <Grid item xs={12} md={6} lg={4}>
              <Paper
                variant="outlined"
                sx={{
                  borderRadius: 1,
                  overflow: "hidden",
                  borderColor:
                    expandedFilter === "tags" ? "primary.main" : "divider",
                }}
              >
                <ListItemButton
                  onClick={() => toggleFilterSection("tags")}
                  sx={{
                    bgcolor:
                      expandedFilter === "tags"
                        ? "action.hover"
                        : "transparent",
                    "&:hover": { bgcolor: "action.hover" },
                  }}
                >
                  <ListItemIcon>
                    <LabelIcon
                      color={filters.tags.length > 0 ? "primary" : "action"}
                    />
                  </ListItemIcon>
                  <ListItemText
                    primary="Tags"
                    primaryTypographyProps={{
                      fontWeight: filters.tags.length > 0 ? 600 : "normal",
                      color:
                        filters.tags.length > 0 ? "primary" : "text.primary",
                    }}
                  />
                  {expandedFilter === "tags" ? (
                    <ExpandLessIcon />
                  ) : (
                    <ExpandMoreIcon />
                  )}
                  {filters.tags.length > 0 && (
                    <Chip
                      label={filters.tags.length}
                      size="small"
                      color="primary"
                      sx={{ ml: 1 }}
                    />
                  )}
                </ListItemButton>

                <Collapse
                  in={expandedFilter === "tags"}
                  timeout="auto"
                  unmountOnExit
                >
                  <Box sx={{ p: 2, pt: 1 }}>
                    <Autocomplete
                      multiple
                      options={Array.from(
                        new Set([...TASK_TAGS, ...filterOptions.tags])
                      )}
                      value={filters.tags}
                      onChange={(event, newValue) => {
                        handleFilterChange("tags", newValue);
                      }}
                      renderTags={(value, getTagProps) =>
                        value.map((option, index) => (
                          <Chip
                            {...getTagProps({ index })}
                            key={option}
                            label={option}
                            size="small"
                            sx={{
                              m: 0.5,
                              "& .MuiChip-deleteIcon": {
                                color: "text.secondary",
                                "&:hover": {
                                  color: "error.main",
                                },
                              },
                            }}
                          />
                        ))
                      }
                      renderInput={(params) => (
                        <TextField
                          {...params}
                          variant="outlined"
                          size="small"
                          placeholder="Select tags..."
                        />
                      )}
                      renderOption={(props, option, { selected }) => (
                        <li {...props}>
                          <Checkbox
                            icon={<CheckBoxOutlineBlankIcon fontSize="small" />}
                            checkedIcon={<CheckBoxIcon fontSize="small" />}
                            style={{ marginRight: 8 }}
                            checked={selected}
                          />
                          {option}
                        </li>
                      )}
                      fullWidth
                      disableClearable={filters.tags.length === 0}
                      clearOnBlur={false}
                      sx={{ "& .MuiAutocomplete-inputRoot": { p: "6px 9px" } }}
                    />

                    {filters.tags.length > 0 && (
                      <Box sx={{ mt: 1, textAlign: "right" }}>
                        <Button
                          size="small"
                          onClick={() => handleFilterChange("tags", [])}
                          startIcon={<ClearIcon fontSize="small" />}
                        >
                          Clear All
                        </Button>
                      </Box>
                    )}

                    <Box
                      sx={{
                        mt: 1,
                        display: "flex",
                        flexWrap: "wrap",
                        gap: 0.5,
                      }}
                    >
                      {TASK_TAGS.slice(0, 10).map((tag) => (
                        <Chip
                          key={tag}
                          label={tag}
                          size="small"
                          variant={
                            filters.tags.includes(tag) ? "filled" : "outlined"
                          }
                          color={
                            filters.tags.includes(tag) ? "primary" : "default"
                          }
                          onClick={() => {
                            const newTags = filters.tags.includes(tag)
                              ? filters.tags.filter((t) => t !== tag)
                              : [...filters.tags, tag];
                            handleFilterChange("tags", newTags);
                          }}
                          sx={{
                            "&:hover": {
                              bgcolor: "action.hover",
                            },
                            cursor: "pointer",
                          }}
                        />
                      ))}
                    </Box>
                  </Box>
                </Collapse>
              </Paper>
            </Grid>

            {/* Priority Filter */}
            <Grid item xs={12} md={6} lg={4}>
              <Paper
                variant="outlined"
                sx={{
                  borderRadius: 1,
                  overflow: "hidden",
                  borderColor:
                    expandedFilter === "priorities"
                      ? "primary.main"
                      : "divider",
                }}
              >
                <ListItemButton
                  onClick={() => toggleFilterSection("priorities")}
                  sx={{
                    bgcolor:
                      expandedFilter === "priorities"
                        ? "action.hover"
                        : "transparent",
                    "&:hover": { bgcolor: "action.hover" },
                  }}
                >
                  <ListItemIcon>
                    <FilterAltIcon
                      color={
                        filters.priorities.length > 0 ? "primary" : "action"
                      }
                      fontSize="small"
                    />
                  </ListItemIcon>
                  <ListItemText
                    primary="Priority"
                    primaryTypographyProps={{
                      fontWeight:
                        filters.priorities.length > 0 ? 600 : "normal",
                      color:
                        filters.priorities.length > 0
                          ? "primary"
                          : "text.primary",
                    }}
                  />
                  {expandedFilter === "priorities" ? (
                    <ExpandLessIcon />
                  ) : (
                    <ExpandMoreIcon />
                  )}
                  {filters.priorities.length > 0 && (
                    <Chip
                      label={filters.priorities.length}
                      size="small"
                      color="primary"
                      sx={{ ml: 1 }}
                    />
                  )}
                </ListItemButton>

                <Collapse
                  in={expandedFilter === "priorities"}
                  timeout="auto"
                  unmountOnExit
                >
                  <Box sx={{ p: 2, pt: 1 }}>
                    <FormGroup>
                      {Object.entries(TASK_PRIORITY).map(([key, value]) => (
                        <FormControlLabel
                          key={key}
                          control={
                            <Checkbox
                              checked={filters.priorities.includes(value)}
                              onChange={(e) => {
                                const newPriorities = e.target.checked
                                  ? [...filters.priorities, value]
                                  : filters.priorities.filter(
                                      (p) => p !== value
                                    );
                                handleFilterChange("priorities", newPriorities);
                              }}
                              color="primary"
                              size="small"
                              icon={
                                <CheckBoxOutlineBlankIcon fontSize="small" />
                              }
                              checkedIcon={<CheckBoxIcon fontSize="small" />}
                            />
                          }
                          label={
                            <Box sx={{ display: "flex", alignItems: "center" }}>
                              {getPriorityChip(value)}
                              <Box sx={{ ml: 1 }}>
                                {key.charAt(0) + key.slice(1).toLowerCase()}
                              </Box>
                            </Box>
                          }
                          sx={{
                            "& .MuiFormControlLabel-label": {
                              fontSize: "0.875rem",
                              color: filters.priorities.includes(value)
                                ? "primary.main"
                                : "text.primary",
                              fontWeight: filters.priorities.includes(value)
                                ? 500
                                : "normal",
                            },
                            mb: 0.5,
                            "&:hover": {
                              bgcolor: "action.hover",
                              borderRadius: 1,
                            },
                            px: 1,
                            mx: -1,
                          }}
                        />
                      ))}
                    </FormGroup>

                    {filters.priorities.length > 0 && (
                      <Box sx={{ mt: 1, textAlign: "right" }}>
                        <Button
                          size="small"
                          onClick={() => handleFilterChange("priorities", [])}
                          startIcon={<ClearIcon fontSize="small" />}
                        >
                          Clear
                        </Button>
                      </Box>
                    )}
                  </Box>
                </Collapse>
              </Paper>
            </Grid>

            {/* Assigned To Filter */}
            <Grid item xs={12} md={6} lg={4}>
              <Paper
                variant="outlined"
                sx={{
                  borderRadius: 1,
                  overflow: "hidden",
                  borderColor:
                    expandedFilter === "assignedTo"
                      ? "primary.main"
                      : "divider",
                }}
              >
                <ListItemButton
                  onClick={() => toggleFilterSection("assignedTo")}
                  sx={{
                    bgcolor:
                      expandedFilter === "assignedTo"
                        ? "action.hover"
                        : "transparent",
                    "&:hover": { bgcolor: "action.hover" },
                  }}
                >
                  <ListItemIcon>
                    <PersonIcon
                      color={
                        filters.assignedTo.length > 0 ? "primary" : "action"
                      }
                    />
                  </ListItemIcon>
                  <ListItemText
                    primary="Assigned To"
                    primaryTypographyProps={{
                      fontWeight:
                        filters.assignedTo.length > 0 ? 600 : "normal",
                      color:
                        filters.assignedTo.length > 0
                          ? "primary"
                          : "text.primary",
                    }}
                  />
                  {expandedFilter === "assignedTo" ? (
                    <ExpandLessIcon />
                  ) : (
                    <ExpandMoreIcon />
                  )}
                  {filters.assignedTo.length > 0 && (
                    <Chip
                      label={filters.assignedTo.length}
                      size="small"
                      color="primary"
                      sx={{ ml: 1 }}
                    />
                  )}
                </ListItemButton>

                <Collapse
                  in={expandedFilter === "assignedTo"}
                  timeout="auto"
                  unmountOnExit
                >
                  <Box sx={{ p: 2, pt: 1, maxHeight: 300, overflowY: "auto" }}>
                    <Autocomplete
                      multiple
                      options={filterOptions.assignees}
                      getOptionLabel={(option) => option.name || "Unassigned"}
                      value={filterOptions.assignees.filter((user) =>
                        filters.assignedTo.includes(user.id)
                      )}
                      onChange={(event, newValue) => {
                        handleFilterChange(
                          "assignedTo",
                          newValue.map((user) => user.id)
                        );
                      }}
                      renderTags={(value, getTagProps) =>
                        value.map((option, index) => (
                          <Chip
                            {...getTagProps({ index })}
                            key={option.id}
                            avatar={
                              option.photo ? (
                                <Avatar
                                  alt={option.name}
                                  src={option.photo}
                                  sx={{ width: 24, height: 24 }}
                                />
                              ) : (
                                <Avatar
                                  sx={{
                                    width: 24,
                                    height: 24,
                                    fontSize: "0.75rem",
                                  }}
                                >
                                  {option.name
                                    ? option.name.charAt(0).toUpperCase()
                                    : "?"}
                                </Avatar>
                              )
                            }
                            label={option.name || "Unassigned"}
                            size="small"
                            sx={{
                              m: 0.5,
                              "& .MuiChip-deleteIcon": {
                                color: "text.secondary",
                                "&:hover": {
                                  color: "error.main",
                                },
                              },
                            }}
                          />
                        ))
                      }
                      renderInput={(params) => (
                        <TextField
                          {...params}
                          variant="outlined"
                          size="small"
                          placeholder="Select assignees..."
                        />
                      )}
                      renderOption={(props, option, { selected }) => (
                        <li {...props}>
                          <Checkbox
                            icon={<CheckBoxOutlineBlankIcon fontSize="small" />}
                            checkedIcon={<CheckBoxIcon fontSize="small" />}
                            style={{ marginRight: 8 }}
                            checked={selected}
                          />
                          <Box
                            sx={{
                              display: "flex",
                              alignItems: "center",
                              gap: 1,
                            }}
                          >
                            {option.photo ? (
                              <Avatar
                                alt={option.name}
                                src={option.photo}
                                sx={{ width: 24, height: 24 }}
                              />
                            ) : (
                              <Avatar
                                sx={{
                                  width: 24,
                                  height: 24,
                                  fontSize: "0.75rem",
                                }}
                              >
                                {option.name
                                  ? option.name.charAt(0).toUpperCase()
                                  : "?"}
                              </Avatar>
                            )}
                            <Box>
                              <Box>{option.name || "Unassigned"}</Box>
                              {option.role && (
                                <Typography
                                  variant="caption"
                                  color="text.secondary"
                                >
                                  {option.role}
                                </Typography>
                              )}
                            </Box>
                          </Box>
                        </li>
                      )}
                      fullWidth
                      disableClearable={filters.assignedTo.length === 0}
                      clearOnBlur={false}
                      sx={{ "& .MuiAutocomplete-inputRoot": { p: "6px 9px" } }}
                    />

                    {filters.assignedTo.length > 0 && (
                      <Box sx={{ mt: 1, textAlign: "right" }}>
                        <Button
                          size="small"
                          onClick={() => handleFilterChange("assignedTo", [])}
                          startIcon={<ClearIcon fontSize="small" />}
                        >
                          Clear All
                        </Button>
                      </Box>
                    )}

                    <Box
                      sx={{
                        mt: 1,
                        display: "flex",
                        flexDirection: "column",
                        gap: 1,
                      }}
                    >
                      <FormControlLabel
                        control={
                          <Checkbox
                            checked={filters.assignedTo.includes("unassigned")}
                            onChange={(e) => {
                              const newAssignedTo = e.target.checked
                                ? [...filters.assignedTo, "unassigned"]
                                : filters.assignedTo.filter(
                                    (id) => id !== "unassigned"
                                  );
                              handleFilterChange("assignedTo", newAssignedTo);
                            }}
                            color="primary"
                            size="small"
                            icon={<CheckBoxOutlineBlankIcon fontSize="small" />}
                            checkedIcon={<CheckBoxIcon fontSize="small" />}
                          />
                        }
                        label={
                          <Box sx={{ display: "flex", alignItems: "center" }}>
                            <Avatar
                              sx={{
                                width: 24,
                                height: 24,
                                mr: 1,
                                bgcolor: "grey.300",
                              }}
                            >
                              <PersonIcon
                                sx={{ color: "grey.600", fontSize: "1rem" }}
                              />
                            </Avatar>
                            <Box>Unassigned</Box>
                          </Box>
                        }
                        sx={{
                          "& .MuiFormControlLabel-label": {
                            fontSize: "0.875rem",
                            color: filters.assignedTo.includes("unassigned")
                              ? "primary.main"
                              : "text.primary",
                            fontWeight: filters.assignedTo.includes(
                              "unassigned"
                            )
                              ? 500
                              : "normal",
                          },
                          "&:hover": {
                            bgcolor: "action.hover",
                            borderRadius: 1,
                          },
                          px: 1,
                          mx: -1,
                          mt: 0.5,
                        }}
                      />

                      {members.slice(0, 5).map((member) => (
                        <FormControlLabel
                          key={member.id}
                          control={
                            <Checkbox
                              checked={filters.assignedTo.includes(member.id)}
                              onChange={(e) => {
                                const newAssignedTo = e.target.checked
                                  ? [...filters.assignedTo, member.id]
                                  : filters.assignedTo.filter(
                                      (id) => id !== member.id
                                    );
                                handleFilterChange("assignedTo", newAssignedTo);
                              }}
                              color="primary"
                              size="small"
                              icon={
                                <CheckBoxOutlineBlankIcon fontSize="small" />
                              }
                              checkedIcon={<CheckBoxIcon fontSize="small" />}
                            />
                          }
                          label={
                            <Box sx={{ display: "flex", alignItems: "center" }}>
                              {member.photoURL ? (
                                <Avatar
                                  alt={member.displayName}
                                  src={member.photoURL}
                                  sx={{ width: 24, height: 24, mr: 1 }}
                                />
                              ) : (
                                <Avatar
                                  sx={{
                                    width: 24,
                                    height: 24,
                                    mr: 1,
                                    fontSize: "0.75rem",
                                    bgcolor: "primary.main",
                                    color: "primary.contrastText",
                                  }}
                                >
                                  {member.displayName
                                    ? member.displayName.charAt(0).toUpperCase()
                                    : "?"}
                                </Avatar>
                              )}
                              <Box>
                                <Box>{member.displayName}</Box>
                                {member.role && (
                                  <Typography
                                    variant="caption"
                                    color="text.secondary"
                                  >
                                    {member.role}
                                  </Typography>
                                )}
                              </Box>
                            </Box>
                          }
                          sx={{
                            "& .MuiFormControlLabel-label": {
                              fontSize: "0.875rem",
                              color: filters.assignedTo.includes(member.id)
                                ? "primary.main"
                                : "text.primary",
                              fontWeight: filters.assignedTo.includes(member.id)
                                ? 500
                                : "normal",
                            },
                            "&:hover": {
                              bgcolor: "action.hover",
                              borderRadius: 1,
                            },
                            px: 1,
                            mx: -1,
                            mt: 0.5,
                          }}
                        />
                      ))}

                      {members.length > 5 && (
                        <Button
                          size="small"
                          onClick={() => setExpandedFilter("allMembers")}
                          sx={{
                            justifyContent: "flex-start",
                            pl: 1,
                            mt: 0.5,
                            color: "text.secondary",
                            "&:hover": {
                              bgcolor: "transparent",
                              color: "primary.main",
                            },
                          }}
                        >
                          + {members.length - 5} more members
                        </Button>
                      )}
                    </Box>
                  </Box>
                </Collapse>
              </Paper>

              {/* All Members Dialog */}
              <Dialog
                open={expandedFilter === "allMembers"}
                onClose={() => setExpandedFilter("assignedTo")}
                maxWidth="sm"
                fullWidth
              >
                <DialogTitle>Select Members</DialogTitle>
                <DialogContent dividers>
                  <Box sx={{ maxHeight: 400, overflowY: "auto" }}>
                    <FormControlLabel
                      control={
                        <Checkbox
                          checked={filters.assignedTo.includes("unassigned")}
                          onChange={(e) => {
                            const newAssignedTo = e.target.checked
                              ? [...filters.assignedTo, "unassigned"]
                              : filters.assignedTo.filter(
                                  (id) => id !== "unassigned"
                                );
                            handleFilterChange("assignedTo", newAssignedTo);
                          }}
                          color="primary"
                          size="small"
                          icon={<CheckBoxOutlineBlankIcon fontSize="small" />}
                          checkedIcon={<CheckBoxIcon fontSize="small" />}
                        />
                      }
                      label={
                        <Box sx={{ display: "flex", alignItems: "center" }}>
                          <Avatar
                            sx={{
                              width: 32,
                              height: 32,
                              mr: 1.5,
                              bgcolor: "grey.300",
                            }}
                          >
                            <PersonIcon sx={{ color: "grey.600" }} />
                          </Avatar>
                          <Box>
                            <Box>Unassigned</Box>
                            <Typography
                              variant="caption"
                              color="text.secondary"
                            >
                              No one assigned
                            </Typography>
                          </Box>
                        </Box>
                      }
                      sx={{
                        width: "100%",
                        m: 0,
                        p: 1,
                        "&:hover": {
                          bgcolor: "action.hover",
                          borderRadius: 1,
                        },
                      }}
                    />

                    {members.map((member) => (
                      <FormControlLabel
                        key={member.id}
                        control={
                          <Checkbox
                            checked={filters.assignedTo.includes(member.id)}
                            onChange={(e) => {
                              const newAssignedTo = e.target.checked
                                ? [...filters.assignedTo, member.id]
                                : filters.assignedTo.filter(
                                    (id) => id !== member.id
                                  );
                              handleFilterChange("assignedTo", newAssignedTo);
                            }}
                            color="primary"
                            size="small"
                            icon={<CheckBoxOutlineBlankIcon fontSize="small" />}
                            checkedIcon={<CheckBoxIcon fontSize="small" />}
                          />
                        }
                        label={
                          <Box sx={{ display: "flex", alignItems: "center" }}>
                            {member.photoURL ? (
                              <Avatar
                                alt={member.displayName}
                                src={member.photoURL}
                                sx={{ width: 32, height: 32, mr: 1.5 }}
                              />
                            ) : (
                              <Avatar
                                sx={{
                                  width: 32,
                                  height: 32,
                                  mr: 1.5,
                                  fontSize: "0.75rem",
                                  bgcolor: "primary.main",
                                  color: "primary.contrastText",
                                }}
                              >
                                {member.displayName
                                  ? member.displayName.charAt(0).toUpperCase()
                                  : "?"}
                              </Avatar>
                            )}
                            <Box>
                              <Box>{member.displayName}</Box>
                              {member.role && (
                                <Typography
                                  variant="caption"
                                  color="text.secondary"
                                >
                                  {member.role}
                                </Typography>
                              )}
                            </Box>
                          </Box>
                        }
                        sx={{
                          width: "100%",
                          m: 0,
                          p: 1,
                          "&:hover": {
                            bgcolor: "action.hover",
                            borderRadius: 1,
                          },
                        }}
                      />
                    ))}
                  </Box>
                </DialogContent>
                <DialogActions>
                  <Button
                    onClick={() => setExpandedFilter("assignedTo")}
                    color="primary"
                  >
                    Done
                  </Button>
                </DialogActions>
              </Dialog>
            </Grid>

            {/* Due Date Filter */}
            <Grid item xs={12} md={6} lg={4}>
              <Paper
                variant="outlined"
                sx={{
                  borderRadius: 1,
                  overflow: "hidden",
                  borderColor:
                    expandedFilter === "dueDate" ? "primary.main" : "divider",
                }}
              >
                <ListItemButton
                  onClick={() => toggleFilterSection("dueDate")}
                  sx={{
                    bgcolor:
                      expandedFilter === "dueDate"
                        ? "action.hover"
                        : "transparent",
                    "&:hover": { bgcolor: "action.hover" },
                  }}
                >
                  <ListItemIcon>
                    <CalendarTodayIcon
                      color={filters.dueDate ? "primary" : "action"}
                    />
                  </ListItemIcon>
                  <ListItemText
                    primary="Due Date"
                    primaryTypographyProps={{
                      fontWeight: filters.dueDate ? 600 : "normal",
                      color: filters.dueDate ? "primary" : "text.primary",
                    }}
                  />
                  {expandedFilter === "dueDate" ? (
                    <ExpandLessIcon />
                  ) : (
                    <ExpandMoreIcon />
                  )}
                </ListItemButton>

                <Collapse
                  in={expandedFilter === "dueDate"}
                  timeout="auto"
                  unmountOnExit
                >
                  <Box sx={{ p: 2, pt: 1 }}>
                    <List dense disablePadding>
                      {[
                        { value: "today", label: "Today" },
                        { value: "tomorrow", label: "Tomorrow" },
                        { value: "this_week", label: "This week" },
                        { value: "this_month", label: "This month" },
                        { value: "overdue", label: "Overdue" },
                        { value: "no_date", label: "No due date" },
                      ].map((option) => (
                        <ListItem
                          key={option.value}
                          disablePadding
                          sx={{
                            borderRadius: 1,
                            mb: 0.5,
                            bgcolor:
                              filters.dueDate === option.value
                                ? "action.selected"
                                : "transparent",
                            "&:hover": {
                              bgcolor: "action.hover",
                            },
                          }}
                        >
                          <ListItemButton
                            onClick={() => {
                              handleFilterChange(
                                "dueDate",
                                filters.dueDate === option.value
                                  ? null
                                  : option.value
                              );
                            }}
                            sx={{ py: 0.5 }}
                          >
                            <ListItemIcon sx={{ minWidth: 36 }}>
                              {filters.dueDate === option.value ? (
                                <RadioButtonCheckedIcon
                                  color="primary"
                                  fontSize="small"
                                />
                              ) : (
                                <RadioButtonUncheckedIcon fontSize="small" />
                              )}
                            </ListItemIcon>
                            <ListItemText
                              primary={option.label}
                              primaryTypographyProps={{
                                fontSize: "0.875rem",
                                color:
                                  filters.dueDate === option.value
                                    ? "primary.main"
                                    : "text.primary",
                                fontWeight:
                                  filters.dueDate === option.value
                                    ? 500
                                    : "normal",
                              }}
                            />
                          </ListItemButton>
                        </ListItem>
                      ))}
                    </List>

                    <Box
                      sx={{
                        mt: 2,
                        pt: 1,
                        borderTop: `1px solid ${theme.palette.divider}`,
                      }}
                    >
                      <DatePicker
                        label="Custom date"
                        value={
                          filters.dueDate &&
                          ![
                            "today",
                            "tomorrow",
                            "this_week",
                            "this_month",
                            "overdue",
                            "no_date",
                          ].includes(filters.dueDate)
                            ? dayjs(filters.dueDate)
                            : null
                        }
                        onChange={(date) => {
                          handleFilterChange(
                            "dueDate",
                            date ? date.format("YYYY-MM-DD") : null
                          );
                        }}
                        slotProps={{
                          textField: {
                            size: "small",
                            fullWidth: true,
                            variant: "outlined",
                            placeholder: "Select a date",
                          },
                        }}
                      />
                    </Box>

                    {filters.dueDate && (
                      <Box sx={{ mt: 2, textAlign: "right" }}>
                        <Button
                          size="small"
                          onClick={() => handleFilterChange("dueDate", null)}
                          startIcon={<ClearIcon fontSize="small" />}
                        >
                          Clear
                        </Button>
                      </Box>
                    )}
                  </Box>
                </Collapse>
              </Paper>
            </Grid>
          </Grid>
        </Paper>
      </Collapse>

      {/* Status Tabs */}
      <Paper
        sx={{ mb: 3, position: "sticky", top: 0, zIndex: 10, boxShadow: 1 }}
      >
        <Tabs
          value={activeTab}
          onChange={(e, newValue) => setActiveTab(newValue)}
          indicatorColor="primary"
          textColor="primary"
          variant="scrollable"
          scrollButtons="auto"
          allowScrollButtonsMobile
          sx={{
            "& .MuiTabs-scrollButtons.Mui-disabled": {
              opacity: 0.3,
            },
          }}
        >
          <Tab
            label={
              <Box sx={{ display: "flex", alignItems: "center" }}>
                <Box component="span" sx={{ mr: 0.5 }}>
                  To Do
                </Box>
                <Chip
                  label={getFilteredTaskCount(TASK_STATUS.TODO)}
                  size="small"
                  color="default"
                  sx={{
                    minWidth: 24,
                    height: 24,
                    "& .MuiChip-label": { px: 0.75 },
                    bgcolor:
                      activeTab === 0 ? "primary.light" : "action.selected",
                    color:
                      activeTab === 0 ? "primary.contrastText" : "text.primary",
                  }}
                />
              </Box>
            }
            sx={{
              textTransform: "none",
              minHeight: 48,
              "&.Mui-selected": {
                color: "primary.main",
                fontWeight: 500,
              },
            }}
          />
          <Tab
            label={
              <Box sx={{ display: "flex", alignItems: "center" }}>
                <Box component="span" sx={{ mr: 0.5 }}>
                  In Progress
                </Box>
                <Chip
                  label={getFilteredTaskCount(TASK_STATUS.IN_PROGRESS)}
                  size="small"
                  color="primary"
                  sx={{
                    minWidth: 24,
                    height: 24,
                    "& .MuiChip-label": { px: 0.75 },
                    bgcolor:
                      activeTab === 1 ? "primary.light" : "action.selected",
                    color:
                      activeTab === 1 ? "primary.contrastText" : "primary.main",
                    borderColor: "primary.main",
                    border: "1px solid",
                    borderColor:
                      activeTab === 1 ? "transparent" : "primary.main",
                  }}
                />
              </Box>
            }
            sx={{
              textTransform: "none",
              minHeight: 48,
              "&.Mui-selected": {
                color: "primary.main",
                fontWeight: 500,
              },
            }}
          />
          <Tab
            label={
              <Box sx={{ display: "flex", alignItems: "center" }}>
                <Box component="span" sx={{ mr: 0.5 }}>
                  Done
                </Box>
                <Chip
                  label={getFilteredTaskCount(TASK_STATUS.DONE)}
                  size="small"
                  color="success"
                  sx={{
                    minWidth: 24,
                    height: 24,
                    "& .MuiChip-label": { px: 0.75 },
                    bgcolor:
                      activeTab === 2 ? "success.light" : "action.selected",
                    color:
                      activeTab === 2 ? "success.contrastText" : "success.main",
                    border: "1px solid",
                    borderColor:
                      activeTab === 2 ? "transparent" : "success.main",
                  }}
                />
              </Box>
            }
            sx={{
              textTransform: "none",
              minHeight: 48,
              "&.Mui-selected": {
                color: "success.main",
                fontWeight: 500,
              },
            }}
          />
        </Tabs>
      </Paper>

      {loading && !tasks.length ? (
        <Box display="flex" justifyContent="center" my={4}>
          <CircularProgress />
        </Box>
      ) : error ? (
        <Alert severity="error" sx={{ mb: 3 }}>
          {error}
        </Alert>
      ) : (
        <TaskList
          tasks={sortedTasks}
          onEdit={handleOpenTaskForm}
          onDelete={handleDeleteTask}
          onStatusChange={handleStatusChange}
          onAddComment={handleAddComment}
          onUpdateComment={handleUpdateComment}
          onDeleteComment={handleDeleteComment}
          currentUserId={currentUser?.uid}
          companyId={currentCompany?.id}
          projectId={projectId}
        />
      )}

      <TaskForm
        open={showTaskForm}
        onClose={handleCloseTaskForm}
        onSubmit={handleSaveTask}
        task={editingTask}
        members={members}
        projectId={projectId}
      />

      <Snackbar
        open={snackbar.open}
        autoHideDuration={6000}
        onClose={() => setSnackbar((prev) => ({ ...prev, open: false }))}
        anchorOrigin={{ vertical: "bottom", horizontal: "right" }}
      >
        <Alert
          onClose={() => setSnackbar((prev) => ({ ...prev, open: false }))}
          severity={snackbar.severity}
          sx={{ width: "100%" }}
          variant="filled"
        >
          {snackbar.message}
        </Alert>
      </Snackbar>
    </Container>
  );
};

export default ProjectTasks;
