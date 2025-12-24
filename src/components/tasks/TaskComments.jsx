import React, { useState, useEffect } from "react";
import {
  Box,
  Typography,
  TextField,
  Button,
  Avatar,
  List,
  ListItem,
  ListItemAvatar,
  ListItemText,
  IconButton,
  Divider,
  Paper,
  Menu,
  MenuItem,
  useTheme,
} from "@mui/material";
import {
  Send as SendIcon,
  MoreVert as MoreVertIcon,
  Edit as EditIcon,
  Delete as DeleteIcon,
} from "@mui/icons-material";
import { formatDistanceToNow } from "date-fns";
import { useAuth } from "../../context/AuthContext";

const TaskComments = ({
  comments = [],
  onAddComment,
  onUpdateComment,
  onDeleteComment,
  loading = false,
}) => {
  const [commentText, setCommentText] = useState("");
  const [editingComment, setEditingComment] = useState(null);
  const [anchorEl, setAnchorEl] = useState(null);
  const [selectedComment, setSelectedComment] = useState(null);
  const theme = useTheme();
  const { currentUser } = useAuth();

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!commentText.trim()) return;

    if (editingComment) {
      onUpdateComment(editingComment.id, { text: commentText });
      setEditingComment(null);
    } else {
      onAddComment({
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
    }

    setCommentText("");
  };

  const handleMenuClick = (event, comment) => {
    setAnchorEl(event.currentTarget);
    setSelectedComment(comment);
  };

  const handleMenuClose = () => {
    setAnchorEl(null);
    setSelectedComment(null);
  };

  const handleEditComment = () => {
    if (selectedComment) {
      setEditingComment(selectedComment);
      setCommentText(selectedComment.text);
      handleMenuClose();
    }
  };

  const handleDeleteComment = () => {
    if (selectedComment) {
      onDeleteComment(selectedComment.id);
      handleMenuClose();
    }
  };

  const isCurrentUserComment = (comment) => {
    return comment.userId === currentUser?.uid;
  };

  return (
    <Box sx={{ mt: 4 }}>
      <Typography variant="h6" gutterBottom>
        Comments ({comments.length})
      </Typography>

      <Paper
        component="form"
        onSubmit={handleSubmit}
        sx={{
          p: 2,
          mb: 3,
          display: "flex",
          alignItems: "flex-start",
          gap: 1,
        }}
      >
        <Avatar
          src={currentUser?.photoURL}
          alt={currentUser?.displayName || "User"}
          sx={{ width: 40, height: 40, mt: 1 }}
        />
        <Box sx={{ flexGrow: 1 }}>
          <TextField
            fullWidth
            multiline
            minRows={2}
            maxRows={6}
            variant="outlined"
            placeholder={
              editingComment ? "Edit your comment..." : "Add a comment..."
            }
            value={commentText}
            onChange={(e) => setCommentText(e.target.value)}
            disabled={loading}
          />
          <Box sx={{ display: "flex", justifyContent: "flex-end", mt: 1 }}>
            {editingComment && (
              <Button
                size="small"
                onClick={() => {
                  setEditingComment(null);
                  setCommentText("");
                }}
                disabled={loading}
                sx={{ mr: 1 }}
              >
                Cancel
              </Button>
            )}
            <Button
              type="submit"
              variant="contained"
              size="small"
              disabled={!commentText.trim() || loading}
              startIcon={<SendIcon />}
            >
              {editingComment ? "Update" : "Comment"}
            </Button>
          </Box>
        </Box>
      </Paper>

      <List sx={{ width: "100%", bgcolor: "background.paper" }}>
        {comments.length === 0 ? (
          <Typography
            variant="body2"
            color="textSecondary"
            sx={{ textAlign: "center", py: 2 }}
          >
            No comments yet. Be the first to comment!
          </Typography>
        ) : (
          comments.map((comment) => (
            <React.Fragment key={comment.id}>
              <ListItem
                alignItems="flex-start"
                secondaryAction={
                  isCurrentUserComment(comment) && (
                    <IconButton
                      edge="end"
                      aria-label="more"
                      onClick={(e) => handleMenuClick(e, comment)}
                      size="small"
                      sx={{ opacity: 0.7, "&:hover": { opacity: 1 } }}
                    >
                      <MoreVertIcon />
                    </IconButton>
                  )
                }
              >
                <ListItemAvatar>
                  <Avatar
                    alt={comment.userDisplayName}
                    src={comment.userPhotoURL}
                  />
                </ListItemAvatar>
                <ListItemText
                  primary={
                    <Box sx={{ display: "flex", alignItems: "center", gap: 1 }}>
                      <Typography
                        component="span"
                        variant="subtitle2"
                        sx={{ fontWeight: 600 }}
                      >
                        {comment.userDisplayName}
                      </Typography>
                      <Typography
                        component="span"
                        variant="caption"
                        color="textSecondary"
                      >
                        {formatDistanceToNow(new Date(comment.createdAt), {
                          addSuffix: true,
                        })}
                        {comment.updatedAt !== comment.createdAt && " (edited)"}
                      </Typography>
                    </Box>
                  }
                  secondary={
                    <Typography
                      component="span"
                      variant="body2"
                      color="text.primary"
                      sx={{
                        whiteSpace: "pre-wrap",
                        wordBreak: "break-word",
                        display: "inline-block",
                        width: "100%",
                      }}
                    >
                      {comment.text}
                    </Typography>
                  }
                />
              </ListItem>
              <Divider variant="inset" component="li" />
            </React.Fragment>
          ))
        )}
      </List>

      {/* Comment actions menu */}
      <Menu
        anchorEl={anchorEl}
        open={Boolean(anchorEl)}
        onClose={handleMenuClose}
        onClick={handleMenuClose}
      >
        <MenuItem onClick={handleEditComment}>
          <EditIcon fontSize="small" sx={{ mr: 1 }} />
          Edit
        </MenuItem>
        <MenuItem
          onClick={handleDeleteComment}
          sx={{ color: theme.palette.error.main }}
        >
          <DeleteIcon fontSize="small" sx={{ mr: 1 }} />
          Delete
        </MenuItem>
      </Menu>
    </Box>
  );
};

export default TaskComments;
