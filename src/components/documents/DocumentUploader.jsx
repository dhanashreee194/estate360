// src/components/documents/DocumentUploader.jsx
import React, { useCallback, useState } from "react";
import { useDropzone } from "react-dropzone";
import {
  Box,
  Typography,
  Button,
  CircularProgress,
  Paper,
  List,
  ListItem,
  ListItemIcon,
  ListItemText,
  IconButton,
  LinearProgress,
} from "@mui/material";
import {
  CloudUpload as UploadIcon,
  InsertDriveFile as FileIcon,
  Close as CloseIcon,
  CheckCircle as CheckCircleIcon,
} from "@mui/icons-material";
import { styled } from "@mui/material/styles";

const Dropzone = styled(Paper)(({ theme, isDragActive }) => ({
  border: `2px dashed ${
    isDragActive ? theme.palette.primary.main : theme.palette.divider
  }`,
  borderRadius: theme.shape.borderRadius,
  padding: theme.spacing(4),
  textAlign: "center",
  cursor: "pointer",
  backgroundColor: isDragActive ? "rgba(25, 118, 210, 0.04)" : "transparent",
  transition: "all 0.2s ease-in-out",
  "&:hover": {
    borderColor: theme.palette.primary.main,
    backgroundColor: "rgba(25, 118, 210, 0.04)",
  },
}));

const FileList = styled(List)(({ theme }) => ({
  marginTop: theme.spacing(2),
  maxHeight: 200,
  overflow: "auto",
}));

const DocumentUploader = ({
  onUpload,
  projectId,
  multiple = true,
  accept = {
    "application/pdf": [".pdf"],
    "application/msword": [".doc"],
    "application/vnd.openxmlformats-officedocument.wordprocessingml.document": [
      ".docx",
    ],
    "application/vnd.ms-excel": [".xls"],
    "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet": [
      ".xlsx",
    ],
    "application/vnd.ms-powerpoint": [".ppt"],
    "application/vnd.openxmlformats-officedocument.presentationml.presentation":
      [".pptx"],
    "image/*": [".jpg", ".jpeg", ".png", ".gif"],
    "text/plain": [".txt"],
  },
  maxSize = 10 * 1024 * 1024, // 10MB
  disabled = false,
}) => {
  const [files, setFiles] = useState([]);
  const [uploading, setUploading] = useState(false);
  const [progress, setProgress] = useState({});

  const onDrop = useCallback((acceptedFiles, rejectedFiles) => {
    if (rejectedFiles.length > 0) {
      // Handle rejected files
      console.warn("Rejected files:", rejectedFiles);
    }

    const newFiles = acceptedFiles.map((file) => ({
      file,
      id: Math.random().toString(36).substr(2, 9),
      progress: 0,
      status: "pending",
    }));

    setFiles((prev) => [...prev, ...newFiles]);
  }, []);

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    accept,
    maxSize,
    multiple,
    disabled: disabled || uploading,
  });

  const removeFile = (fileId) => {
    setFiles((prev) => prev.filter((f) => f.id !== fileId));
  };

  const handleUpload = async () => {
    if (files.length === 0) return;

    setUploading(true);
    const uploadResults = [];

    for (const fileObj of files) {
      try {
        setFiles((prev) =>
          prev.map((f) =>
            f.id === fileObj.id ? { ...f, status: "uploading", progress: 0 } : f
          )
        );

        const uploadTask = uploadDocument(fileObj.file, projectId, {
          name: fileObj.file.name,
          type: fileObj.file.type,
          size: fileObj.file.size,
          projectId,
          uploadedBy: "currentUserId", // Replace with actual user ID from auth context
        });

        // If you want to track upload progress:
        // uploadTask.on('state_changed',
        //   (snapshot) => {
        //     const progress = (snapshot.bytesTransferred / snapshot.totalBytes) * 100;
        //     setProgress(prev => ({ ...prev, [fileObj.id]: progress }));
        //     setFiles(prev =>
        //       prev.map(f =>
        //         f.id === fileObj.id ? { ...f, progress } : f
        //       )
        //     );
        //   }
        // );

        const result = await uploadTask;
        uploadResults.push(result);

        setFiles((prev) =>
          prev.map((f) =>
            f.id === fileObj.id
              ? { ...f, status: "completed", progress: 100 }
              : f
          )
        );
      } catch (error) {
        console.error(`Error uploading ${fileObj.file.name}:`, error);
        setFiles((prev) =>
          prev.map((f) =>
            f.id === fileObj.id
              ? { ...f, status: "error", error: error.message }
              : f
          )
        );
      }
    }

    setUploading(false);
    onUpload?.(uploadResults);
  };

  return (
    <Box>
      <Dropzone {...getRootProps()} isDragActive={isDragActive}>
        <input {...getInputProps()} />
        <UploadIcon color="action" fontSize="large" />
        <Typography variant="h6" gutterBottom>
          {isDragActive
            ? "Drop the files here"
            : "Drag & drop files here, or click to select"}
        </Typography>
        <Typography variant="body2" color="textSecondary">
          {Object.values(accept).flat().join(", ").toUpperCase()} (max{" "}
          {maxSize / (1024 * 1024)}MB)
        </Typography>
        <Box mt={2}>
          <Button
            variant="contained"
            color="primary"
            disabled={disabled || uploading}
          >
            Select Files
          </Button>
        </Box>
      </Dropzone>

      {files.length > 0 && (
        <Box mt={3}>
          <FileList>
            {files.map((fileObj) => (
              <ListItem
                key={fileObj.id}
                secondaryAction={
                  fileObj.status !== "uploading" && (
                    <IconButton
                      edge="end"
                      onClick={() => removeFile(fileObj.id)}
                      disabled={uploading}
                    >
                      <CloseIcon />
                    </IconButton>
                  )
                }
              >
                <ListItemIcon>
                  <FileIcon />
                </ListItemIcon>
                <ListItemText
                  primary={fileObj.file.name}
                  secondary={`${(fileObj.file.size / 1024).toFixed(1)} KB`}
                />
                <Box sx={{ width: "100px", ml: 2 }}>
                  {fileObj.status === "uploading" && (
                    <LinearProgress
                      variant="determinate"
                      value={fileObj.progress}
                    />
                  )}
                  {fileObj.status === "completed" && (
                    <CheckCircleIcon color="success" />
                  )}
                  {fileObj.status === "error" && (
                    <Typography variant="caption" color="error">
                      Error
                    </Typography>
                  )}
                </Box>
              </ListItem>
            ))}
          </FileList>

          <Box mt={2} display="flex" justifyContent="flex-end">
            <Button
              variant="outlined"
              onClick={() => setFiles([])}
              disabled={uploading}
              sx={{ mr: 2 }}
            >
              Clear All
            </Button>
            <Button
              variant="contained"
              color="primary"
              onClick={handleUpload}
              disabled={uploading || files.length === 0}
              startIcon={uploading ? <CircularProgress size={20} /> : null}
            >
              {uploading ? "Uploading..." : "Upload Files"}
            </Button>
          </Box>
        </Box>
      )}
    </Box>
  );
};

export default DocumentUploader;
