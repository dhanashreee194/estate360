import React, { useState, useEffect } from "react";
import {
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Button,
  TextField,
  FormControl,
  InputLabel,
  Select,
  MenuItem,
  Grid,
  Typography,
  FormHelperText,
  Box,
} from "@mui/material";
import { DatePicker } from "@mui/x-date-pickers/DatePicker";
import { LocalizationProvider } from "@mui/x-date-pickers/LocalizationProvider";
import { AdapterDateFns } from "@mui/x-date-pickers/AdapterDateFns";
import {
  TASK_STATUS,
  TASK_PRIORITY,
  TASK_CATEGORIES,
  TASK_TAGS,
} from "../../services/taskService";
import { Autocomplete, Chip } from "@mui/material";
import { useTheme } from "@mui/material/styles";

const TaskForm = ({
  open,
  onClose,
  onSubmit,
  task = null,
  projectId,
  companyId,
  users = [],
  loading = false,
}) => {
  const theme = useTheme();
  const [formData, setFormData] = useState({
    title: "",
    description: "",
    status: TASK_STATUS.TODO,
    priority: TASK_PRIORITY.MEDIUM,
    category: TASK_CATEGORIES.OTHER,
    tags: [],
    dueDate: null,
    assignedTo: "",
  });

  const [tagInput, setTagInput] = useState("");

  const [errors, setErrors] = useState({});

  useEffect(() => {
    if (task) {
      setFormData({
        title: task.title || "",
        description: task.description || "",
        status: task.status || TASK_STATUS.TODO,
        priority: task.priority || TASK_PRIORITY.MEDIUM,
        category: task.category || TASK_CATEGORIES.OTHER,
        tags: task.tags || [],
        dueDate: task.dueDate ? new Date(task.dueDate) : null,
        assignedTo: task.assignedTo || "",
      });
    } else {
      setFormData({
        title: "",
        description: "",
        status: TASK_STATUS.TODO,
        priority: TASK_PRIORITY.MEDIUM,
        category: TASK_CATEGORIES.OTHER,
        tags: [],
        dueDate: null,
        assignedTo: "",
      });
    }
  }, [task, open]);

  const validate = () => {
    const newErrors = {};

    if (!formData.title.trim()) {
      newErrors.title = "Title is required";
    }

    if (formData.dueDate && new Date(formData.dueDate) < new Date()) {
      newErrors.dueDate = "Due date cannot be in the past";
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({
      ...prev,
      [name]: value,
    }));

    // Clear error when user starts typing
    if (errors[name]) {
      setErrors((prev) => ({
        ...prev,
        [name]: "",
      }));
    }
  };

  const handleTagInputChange = (e) => {
    setTagInput(e.target.value);
  };

  const handleTagAdd = (e) => {
    if (
      e.key === "Enter" &&
      tagInput.trim() &&
      !formData.tags.includes(tagInput.trim())
    ) {
      e.preventDefault();
      setFormData((prev) => ({
        ...prev,
        tags: [...prev.tags, tagInput.trim()],
      }));
      setTagInput("");
    }
  };

  const handleTagDelete = (tagToDelete) => {
    setFormData((prev) => ({
      ...prev,
      tags: prev.tags.filter((tag) => tag !== tagToDelete),
    }));
  };

  const handleDateChange = (date) => {
    setFormData((prev) => ({
      ...prev,
      dueDate: date,
    }));

    if (errors.dueDate) {
      setErrors((prev) => ({
        ...prev,
        dueDate: "",
      }));
    }
  };

  const handleSubmit = (e) => {
    e.preventDefault();

    if (validate()) {
      const taskData = {
        ...formData,
        companyId,
        projectId,
        // Format date for Firestore
        dueDate: formData.dueDate ? formData.dueDate.toISOString() : null,
        // If no one is assigned, set to null
        assignedTo: formData.assignedTo || null,
      };

      onSubmit(taskData);
    }
  };

  return (
    <Dialog open={open} onClose={onClose} maxWidth="sm" fullWidth>
      <form onSubmit={handleSubmit}>
        <DialogTitle>{task ? "Edit Task" : "Create New Task"}</DialogTitle>
        <DialogContent>
          <Grid container spacing={2} sx={{ mt: 1 }}>
            <Grid item xs={12}>
              <TextField
                fullWidth
                label="Title"
                name="title"
                value={formData.title}
                onChange={handleChange}
                error={!!errors.title}
                helperText={errors.title}
                required
                margin="normal"
              />
            </Grid>

            <Grid item xs={12}>
              <TextField
                fullWidth
                label="Description"
                name="description"
                value={formData.description}
                onChange={handleChange}
                multiline
                rows={4}
                margin="normal"
              />
            </Grid>

            <Grid item xs={12} sm={6}>
              <FormControl fullWidth margin="normal">
                <InputLabel id="status-label">Status</InputLabel>
                <Select
                  labelId="status-label"
                  name="status"
                  value={formData.status}
                  onChange={handleChange}
                  label="Status"
                >
                  <MenuItem value={TASK_STATUS.TODO}>To Do</MenuItem>
                  <MenuItem value={TASK_STATUS.IN_PROGRESS}>
                    In Progress
                  </MenuItem>
                  <MenuItem value={TASK_STATUS.DONE}>Done</MenuItem>
                </Select>
              </FormControl>
            </Grid>

            <Grid item xs={12} sm={6}>
              <FormControl fullWidth margin="normal">
                <InputLabel id="priority-label">Priority</InputLabel>
                <Select
                  labelId="priority-label"
                  name="priority"
                  value={formData.priority}
                  onChange={handleChange}
                  label="Priority"
                >
                  <MenuItem value={TASK_PRIORITY.LOW}>Low</MenuItem>
                  <MenuItem value={TASK_PRIORITY.MEDIUM}>Medium</MenuItem>
                  <MenuItem value={TASK_PRIORITY.HIGH}>High</MenuItem>
                </Select>
              </FormControl>
            </Grid>

            <Grid item xs={12} sm={6}>
              <FormControl fullWidth margin="normal">
                <LocalizationProvider dateAdapter={AdapterDateFns}>
                  <DatePicker
                    label="Due Date"
                    value={formData.dueDate}
                    onChange={handleDateChange}
                    renderInput={(params) => (
                      <TextField
                        {...params}
                        fullWidth
                        error={!!errors.dueDate}
                        helperText={errors.dueDate}
                      />
                    )}
                  />
                </LocalizationProvider>
              </FormControl>
            </Grid>

            <Grid item xs={12} sm={6}>
              <FormControl fullWidth margin="normal">
                <InputLabel id="category-label">Category</InputLabel>
                <Select
                  labelId="category-label"
                  name="category"
                  value={formData.category}
                  onChange={handleChange}
                  label="Category"
                >
                  {Object.entries(TASK_CATEGORIES).map(([key, value]) => (
                    <MenuItem key={value} value={value}>
                      {key.charAt(0) + key.slice(1).toLowerCase()}
                    </MenuItem>
                  ))}
                </Select>
              </FormControl>
            </Grid>

            <Grid item xs={12} sm={6}>
              <FormControl fullWidth margin="normal">
                <InputLabel shrink>Tags</InputLabel>
                <Box
                  sx={{
                    border: `1px solid ${
                      errors.tags
                        ? theme.palette.error.main
                        : "rgba(0, 0, 0, 0.23)"
                    }`,
                    borderRadius: 1,
                    p: 1,
                    minHeight: 56,
                    display: "flex",
                    flexWrap: "wrap",
                    gap: 0.5,
                    "&:hover": {
                      borderColor: errors.tags
                        ? theme.palette.error.main
                        : "rgba(0, 0, 0, 0.87)",
                    },
                    "&:focus-within": {
                      borderColor: theme.palette.primary.main,
                      borderWidth: 2,
                      p: "7px", // Adjust padding to maintain size
                    },
                  }}
                >
                  {formData.tags.map((tag) => (
                    <Chip
                      key={tag}
                      label={tag}
                      onDelete={() => handleTagDelete(tag)}
                      size="small"
                      sx={{
                        "& .MuiChip-deleteIcon": {
                          color: "inherit",
                          "&:hover": { color: "inherit" },
                        },
                      }}
                    />
                  ))}
                  <input
                    type="text"
                    value={tagInput}
                    onChange={handleTagInputChange}
                    onKeyDown={handleTagAdd}
                    placeholder={formData.tags.length ? "" : "Add tags..."}
                    style={{
                      border: "none",
                      outline: "none",
                      fontSize: "0.875rem",
                      flexGrow: 1,
                      minWidth: "100px",
                      padding: "8px 4px",
                      backgroundColor: "transparent",
                    }}
                  />
                </Box>
                <FormHelperText>Press Enter to add tags</FormHelperText>
              </FormControl>
            </Grid>

            <Grid item xs={12} sm={6}>
              <FormControl fullWidth margin="normal">
                <InputLabel id="assigned-to-label">Assign To</InputLabel>
                <Select
                  labelId="assigned-to-label"
                  name="assignedTo"
                  value={formData.assignedTo}
                  onChange={handleChange}
                  label="Assign To"
                >
                  <MenuItem value="">
                    <em>Unassigned</em>
                  </MenuItem>
                  {users.map((user) => (
                    <MenuItem key={user.id} value={user.id}>
                      {user.displayName || user.email}
                    </MenuItem>
                  ))}
                </Select>
              </FormControl>
            </Grid>
          </Grid>
        </DialogContent>
        <DialogActions sx={{ p: 2 }}>
          <Button onClick={onClose} disabled={loading}>
            Cancel
          </Button>
          <Button
            type="submit"
            variant="contained"
            color="primary"
            disabled={loading}
          >
            {loading ? "Saving..." : "Save Task"}
          </Button>
        </DialogActions>
      </form>
    </Dialog>
  );
};

export default TaskForm;
