// src/components/documents/DocumentVersionHistory.jsx
import React from "react";
import {
  List,
  ListItem,
  ListItemIcon,
  ListItemText,
  Typography,
  Avatar,
  Divider,
  IconButton,
  Tooltip,
  Box,
  Chip,
} from "@mui/material";
import {
  CloudDownload as DownloadIcon,
  Restore as RestoreIcon,
  Info as InfoIcon,
} from "@mui/icons-material";
import { formatDistanceToNow } from "date-fns";

const DocumentVersionHistory = ({
  versions,
  onRestore,
  onDownload,
  currentVersion,
}) => {
  if (!versions || versions.length === 0) {
    return (
      <Box p={3} textAlign="center">
        <Typography color="textSecondary">
          No version history available
        </Typography>
      </Box>
    );
  }

  const getVersionLabel = (version) => {
    return `v${version}`;
  };

  return (
    <List>
      {versions.map((version, index) => (
        <React.Fragment key={version.version}>
          <ListItem>
            <ListItemIcon>
              <Avatar>
                <InfoIcon />
              </Avatar>
            </ListItemIcon>
            <ListItemText
              primary={
                <Box display="flex" alignItems="center">
                  <Typography variant="subtitle1" sx={{ mr: 1 }}>
                    {getVersionLabel(version.version)}
                  </Typography>
                  {version.version === currentVersion && (
                    <Chip
                      label="Current"
                      size="small"
                      color="primary"
                      variant="outlined"
                    />
                  )}
                </Box>
              }
              secondary={
                <>
                  <Typography variant="body2" color="textSecondary">
                    Uploaded{" "}
                    {formatDistanceToNow(
                      version.uploadedAt?.toDate?.() || new Date()
                    )}{" "}
                    ago
                  </Typography>
                  <Typography variant="caption" display="block">
                    by {version.uploadedBy || "Unknown User"}
                  </Typography>
                </>
              }
            />
            <Box>
              <Tooltip title="Download this version">
                <IconButton size="small" onClick={() => onDownload?.(version)}>
                  <DownloadIcon fontSize="small" />
                </IconButton>
              </Tooltip>
              {version.version !== currentVersion && (
                <Tooltip title="Restore to this version">
                  <IconButton size="small" onClick={() => onRestore?.(version)}>
                    <RestoreIcon fontSize="small" />
                  </IconButton>
                </Tooltip>
              )}
            </Box>
          </ListItem>
          {index < versions.length - 1 && <Divider component="li" />}
        </React.Fragment>
      ))}
    </List>
  );
};

export default DocumentVersionHistory;
