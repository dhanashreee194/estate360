import React, { useState, useEffect } from "react";
import {
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Paper,
  IconButton,
  Tooltip,
  Chip,
  Box,
  Avatar,
  AvatarGroup,
  Collapse,
  Typography,
  Divider,
  TextField,
  Button,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  useMediaQuery,
  useTheme,
} from "@mui/material";
import {
  Edit as EditIcon,
  Delete as DeleteIcon,
  CheckCircle as CheckCircleIcon,
  RadioButtonUnchecked as RadioButtonUncheckedIcon,
  AccessTime as InProgressIcon,
  Person as PersonIcon,
  Comment as CommentIcon,
  ExpandMore as ExpandMoreIcon,
  ExpandLess as ExpandLessIcon,
  Label as TagIcon,
  Category as CategoryIcon,
  Send as SendIcon,
} from "@mui/icons-material";
import { format, formatDistanceToNow } from "date-fns";
import {
  TASK_STATUS,
  TASK_PRIORITY,
  TASK_CATEGORIES,
} from "../../services/taskService";
import { useAuth } from "../../context/AuthContext";

const getStatusIcon = (status) => {
  switch (status) {
    case TASK_STATUS.DONE:
      return <CheckCircleIcon color="success" />;
    case TASK_STATUS.IN_PROGRESS:
      return <InProgressIcon color="primary" />;
    case TASK_STATUS.TODO:
    default:
      return <RadioButtonUncheckedIcon color="disabled" />;
  }
};

const getCategoryLabel = (category) => {
  const categoryKey =
    Object.entries(TASK_CATEGORIES).find(
      ([, value]) => value === category
    )?.[0] || "";

  return categoryKey
    .split("_")
    .map((word) => word.charAt(0) + word.slice(1).toLowerCase())
    .join(" ");
};

const priorityColors = {
  [TASK_PRIORITY.LOW]: "info",
  [TASK_PRIORITY.MEDIUM]: "warning",
  [TASK_PRIORITY.HIGH]: "error",
};

const getPriorityChip = (priority) => {
  let color = "default";

  switch (priority) {
    case TASK_PRIORITY.HIGH:
      color = "error";
      break;
    case TASK_PRIORITY.MEDIUM:
      color = "warning";
      break;
    case TASK_PRIORITY.LOW:
    default:
      color = "info";
  }

  return (
    <Chip
      label={priority}
      size="small"
      color={color}
      variant="outlined"
      sx={{
        textTransform: "capitalize",
        fontWeight: 500,
        "& .MuiChip-label": {
          px: 1,
        },
      }}
    />
  );
};

const TaskList = ({
  tasks,
  onEdit,
  onDelete,
  onStatusChange,
  onAddComment,
  currentUserId,
  companyId,
  projectId,
  showProject = false,
}) => {
  const theme = useTheme();
  const isMobile = useMediaQuery(theme.breakpoints.down("sm"));
  const [expandedTask, setExpandedTask] = useState(null);
  const [commentText, setCommentText] = useState("");
  const [commentingOnTask, setCommentingOnTask] = useState(null);
  const { currentUser } = useAuth();
  const [localTasks, setLocalTasks] = useState(tasks || []);

  useEffect(() => {
    setLocalTasks(tasks || []);
  }, [tasks]);

  const handleExpandTask = (taskId) => {
    setExpandedTask(expandedTask === taskId ? null : taskId);
  };

  const handleAddComment = (taskId) => {
    if (!commentText.trim()) return;

    onAddComment(taskId, {
      text: commentText,
      userId: currentUser.uid,
      userDisplayName:
        currentUser.displayName || currentUser.email.split("@")[0],
      userPhotoURL:
        currentUser.photoURL ||
        `https://ui-avatars.com/api/?name=${encodeURIComponent(
          currentUser.displayName || currentUser.email
        )}`,
    });

    setCommentText("");
    setCommentingOnTask(null);
  };

  const renderMobileTask = (task) => (
    <Paper sx={{ mb: 2, p: 2 }} elevation={1}>
      <Box sx={{ display: "flex", justifyContent: "space-between", mb: 1 }}>
        <Box
          sx={{
            display: "flex",
            alignItems: "center",
            flex: 1,
            overflow: "hidden",
          }}
        >
          <Tooltip title={task.status}>
            <IconButton
              size="small"
              onClick={() =>
                onStatusChange(task.id, getNextStatus(task.status))
              }
              sx={{ mr: 1 }}
            >
              {getStatusIcon(task.status)}
            </IconButton>
          </Tooltip>
          <Typography
            variant="subtitle2"
            sx={{
              fontWeight: 600,
              textDecoration:
                task.status === TASK_STATUS.DONE ? "line-through" : "none",
              color:
                task.status === TASK_STATUS.DONE
                  ? "text.secondary"
                  : "text.primary",
              whiteSpace: "nowrap",
              overflow: "hidden",
              textOverflow: "ellipsis",
            }}
          >
            {task.title}
          </Typography>
        </Box>
        <Box>
          <IconButton size="small" onClick={() => onEdit(task)}>
            <EditIcon fontSize="small" />
          </IconButton>
          <IconButton size="small" onClick={() => onDelete(task.id)}>
            <DeleteIcon fontSize="small" color="error" />
          </IconButton>
          <IconButton size="small" onClick={() => handleExpandTask(task.id)}>
            {expandedTask === task.id ? <ExpandLessIcon /> : <ExpandMoreIcon />}
          </IconButton>
        </Box>
      </Box>

      <Collapse in={expandedTask === task.id} timeout="auto" unmountOnExit>
        <Box sx={{ pl: 4, pt: 1 }}>
          <Box sx={{ mb: 1.5 }}>
            <Typography variant="caption" color="text.secondary">
              Description:
            </Typography>
            <Typography variant="body2" sx={{ whiteSpace: "pre-line" }}>
              {task.description || "No description"}
            </Typography>
          </Box>

          <Box sx={{ display: "flex", flexWrap: "wrap", gap: 1, mb: 1.5 }}>
            <Chip
              icon={<CategoryIcon fontSize="small" />}
              label={getCategoryLabel(task.category)}
              size="small"
              variant="outlined"
              color="primary"
            />
            {task.tags?.map((tag, index) => (
              <Chip
                key={index}
                icon={<TagIcon fontSize="small" />}
                label={tag}
                size="small"
                variant="outlined"
              />
            ))}
          </Box>

          <Box sx={{ display: "flex", alignItems: "center", mb: 1.5 }}>
            <Typography variant="caption" color="text.secondary" sx={{ mr: 1 }}>
              Priority:
            </Typography>
            {getPriorityChip(task.priority)}
          </Box>

          {task.dueDate && (
            <Box sx={{ mb: 1.5 }}>
              <Typography variant="caption" color="text.secondary">
                Due:
              </Typography>
              <Typography variant="body2">
                {format(new Date(task.dueDate), "MMM d, yyyy")}
              </Typography>
            </Box>
          )}

          <Box sx={{ display: "flex", alignItems: "center", mb: 1.5 }}>
            <Typography variant="caption" color="text.secondary" sx={{ mr: 1 }}>
              Assigned to:
            </Typography>
            {task.assignedTo ? (
              <Avatar
                src={task.assignedToPhoto}
                alt={task.assignedToName}
                sx={{ width: 24, height: 24, fontSize: "0.75rem" }}
              >
                {task.assignedToName?.charAt(0) || "?"}
              </Avatar>
            ) : (
              <Typography variant="body2">Unassigned</Typography>
            )}
          </Box>

          <Box sx={{ mt: 2 }}>
            <Box
              sx={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                mb: 1,
              }}
            >
              <Typography
                variant="subtitle2"
                sx={{ display: "flex", alignItems: "center" }}
              >
                <CommentIcon fontSize="small" sx={{ mr: 0.5 }} />
                Comments ({task.comments?.length || 0})
              </Typography>
              <Button
                size="small"
                startIcon={<SendIcon />}
                onClick={() =>
                  setCommentingOnTask(
                    commentingOnTask === task.id ? null : task.id
                  )
                }
              >
                {commentingOnTask === task.id ? "Cancel" : "Add Comment"}
              </Button>
            </Box>

            {commentingOnTask === task.id && (
              <Box sx={{ mb: 2 }}>
                <TextField
                  fullWidth
                  multiline
                  rows={2}
                  variant="outlined"
                  size="small"
                  placeholder="Add a comment..."
                  value={commentText}
                  onChange={(e) => setCommentText(e.target.value)}
                  sx={{ mb: 1 }}
                />
                <Box sx={{ display: "flex", justifyContent: "flex-end" }}>
                  <Button
                    variant="contained"
                    size="small"
                    onClick={() => handleAddComment(task.id)}
                    disabled={!commentText.trim()}
                  >
                    Post Comment
                  </Button>
                </Box>
              </Box>
            )}

            {task.comments?.map((comment, index) => (
              <Box
                key={index}
                sx={{
                  mb: 2,
                  pl: 1,
                  borderLeft: `2px solid ${theme.palette.divider}`,
                }}
              >
                <Box sx={{ display: "flex", alignItems: "center", mb: 0.5 }}>
                  <Avatar
                    src={comment.userPhotoURL}
                    alt={comment.userDisplayName}
                    sx={{ width: 24, height: 24, mr: 1, fontSize: "0.75rem" }}
                  >
                    {comment.userDisplayName?.charAt(0) || "?"}
                  </Avatar>
                  <Typography variant="caption" sx={{ fontWeight: 500, mr: 1 }}>
                    {comment.userDisplayName}
                  </Typography>
                  <Typography variant="caption" color="text.secondary">
                    {formatDistanceToNow(new Date(comment.createdAt), {
                      addSuffix: true,
                    })}
                    {comment.updatedAt !== comment.createdAt && " (edited)"}
                  </Typography>
                </Box>
                <Typography
                  variant="body2"
                  sx={{ pl: 4, whiteSpace: "pre-line" }}
                >
                  {comment.text}
                </Typography>
              </Box>
            ))}
          </Box>
        </Box>
      </Collapse>
    </Paper>
  );

  if (isMobile) {
    return (
      <Box sx={{ p: 2 }}>
        {localTasks.map((task) => (
          <React.Fragment key={task.id}>
            {renderMobileTask(task)}
          </React.Fragment>
        ))}
      </Box>
    );
  }

  return (
    <TableContainer component={Paper}>
      <Table>
        <TableHead>
          <TableRow>
            <TableCell>Title</TableCell>
            {showProject && <TableCell>Project</TableCell>}
            <TableCell>Status</TableCell>
            <TableCell>Priority</TableCell>
            <TableCell>Due Date</TableCell>
            <TableCell>Assigned To</TableCell>
            <TableCell>Actions</TableCell>
          </TableRow>
        </TableHead>
        <TableBody>
          {localTasks.map((task) => (
            <TableRow key={task.id}>
              <TableCell>{task.title}</TableCell>
              {showProject && (
                <TableCell>{task.projectName || "N/A"}</TableCell>
              )}
              <TableCell>
                <Box display="flex" alignItems="center" gap={1}>
                  {getStatusIcon(task.status)}
                  <FormControl size="small" variant="standard">
                    <Select
                      value={task.status}
                      onChange={(e) => onStatusChange(task.id, e.target.value)}
                      label="Status"
                      disableUnderline
                      sx={{ fontSize: "0.875rem" }}
                    >
                      <MenuItem value={TASK_STATUS.TODO}>To Do</MenuItem>
                      <MenuItem value={TASK_STATUS.IN_PROGRESS}>
                        In Progress
                      </MenuItem>
                      <MenuItem value={TASK_STATUS.DONE}>Done</MenuItem>
                    </Select>
                  </FormControl>
                </Box>
              </TableCell>
              <TableCell>{getPriorityChip(task.priority)}</TableCell>
              <TableCell>
                {task.dueDate
                  ? format(new Date(task.dueDate), "MMM dd, yyyy")
                  : "No due date"}
              </TableCell>
              <TableCell>{task.assignedToName || "Unassigned"}</TableCell>
              <TableCell>
                <Box display="flex" gap={1}>
                  <Tooltip title="Edit">
                    <IconButton
                      size="small"
                      onClick={() => onEdit(task)}
                      disabled={task.createdBy !== currentUserId}
                    >
                      <EditIcon fontSize="small" />
                    </IconButton>
                  </Tooltip>
                  <Tooltip title="Delete">
                    <IconButton
                      size="small"
                      onClick={() => onDelete(task.id)}
                      disabled={task.createdBy !== currentUserId}
                      color="error"
                    >
                      <DeleteIcon fontSize="small" />
                    </IconButton>
                  </Tooltip>
                </Box>
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </TableContainer>
  );
};

export default React.memo(TaskList);
