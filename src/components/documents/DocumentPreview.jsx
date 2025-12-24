// src/components/documents/DocumentPreview.jsx
import React, { useState, useEffect } from "react";
import {
  Dialog,
  DialogTitle,
  DialogContent,
  IconButton,
  Box,
  CircularProgress,
  Typography,
  Tabs,
  Tab,
  Paper,
} from "@mui/material";
import {
  Close as CloseIcon,
  History as HistoryIcon,
  Info as InfoIcon,
  Edit as EditIcon,
} from "@mui/icons-material";
import {
  getDocumentById,
  getDocumentVersions,
} from "../../services/documentService";

const DocumentPreview = ({ open, onClose, documentId }) => {
  const [document, setDocument] = useState(null);
  const [activeTab, setActiveTab] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    if (!documentId) return;

    const fetchDocument = async () => {
      try {
        setLoading(true);
        const doc = await getDocumentById(documentId);
        setDocument(doc);
      } catch (err) {
        console.error("Error loading document:", err);
        setError("Failed to load document");
      } finally {
        setLoading(false);
      }
    };

    fetchDocument();
  }, [documentId]);

  const handleTabChange = (event, newValue) => {
    setActiveTab(newValue);
  };

  const renderPreview = () => {
    if (!document) return null;

    const fileType = document.type?.toLowerCase() || "";

    if (fileType.includes("pdf")) {
      return (
        <iframe
          src={document.downloadURL}
          style={{ width: "100%", height: "70vh", border: "none" }}
          title={document.name}
        />
      );
    }

    if (fileType.startsWith("image/")) {
      return (
        <Box display="flex" justifyContent="center" p={2}>
          <img
            src={document.downloadURL}
            alt={document.name}
            style={{
              maxWidth: "100%",
              maxHeight: "70vh",
              objectFit: "contain",
            }}
          />
        </Box>
      );
    }

    return (
      <Box p={4} textAlign="center">
        <Typography variant="h6" gutterBottom>
          Preview not available
        </Typography>
        <Typography variant="body1" color="textSecondary">
          This file type cannot be previewed in the browser.
        </Typography>
        <Box mt={2}>
          <a
            href={document.downloadURL}
            target="_blank"
            rel="noopener noreferrer"
            style={{ textDecoration: "none" }}
          >
            <Typography color="primary" variant="button">
              Download File
            </Typography>
          </a>
        </Box>
      </Box>
    );
  };

  const renderMetadata = () => {
    if (!document) return null;

    return (
      <Box p={2}>
        <Typography variant="h6" gutterBottom>
          Document Details
        </Typography>
        <Box mb={2}>
          <Typography variant="subtitle2" color="textSecondary">
            Name
          </Typography>
          <Typography>{document.name}</Typography>
        </Box>
        <Box mb={2}>
          <Typography variant="subtitle2" color="textSecondary">
            Type
          </Typography>
          <Typography>{document.type}</Typography>
        </Box>
        <Box mb={2}>
          <Typography variant="subtitle2" color="textSecondary">
            Size
          </Typography>
          <Typography>{Math.round(document.size / 1024)} KB</Typography>
        </Box>
        <Box mb={2}>
          <Typography variant="subtitle2" color="textSecondary">
            Uploaded
          </Typography>
          <Typography>
            {document.createdAt?.toDate
              ? new Date(document.createdAt.toDate()).toLocaleString()
              : "N/A"}
          </Typography>
        </Box>
        {document.description && (
          <Box mb={2}>
            <Typography variant="subtitle2" color="textSecondary">
              Description
            </Typography>
            <Typography>{document.description}</Typography>
          </Box>
        )}
      </Box>
    );
  };

  const renderVersions = () => {
    // Implement version history
    return (
      <Box p={2}>
        <Typography variant="h6" gutterBottom>
          Version History
        </Typography>
        <Typography color="textSecondary">
          Version history will be displayed here
        </Typography>
      </Box>
    );
  };

  return (
    <Dialog
      open={open}
      onClose={onClose}
      maxWidth="md"
      fullWidth
      PaperProps={{
        style: {
          height: "90vh",
          maxHeight: "800px",
        },
      }}
    >
      <DialogTitle>
        <Box display="flex" justifyContent="space-between" alignItems="center">
          <Typography variant="h6">
            {document?.name || "Document Preview"}
          </Typography>
          <IconButton onClick={onClose} size="small">
            <CloseIcon />
          </IconButton>
        </Box>
      </DialogTitle>

      <Paper square>
        <Tabs
          value={activeTab}
          onChange={handleTabChange}
          variant="fullWidth"
          indicatorColor="primary"
          textColor="primary"
        >
          <Tab label="Preview" icon={<PreviewIcon />} />
          <Tab label="Details" icon={<InfoIcon />} />
          <Tab label="Versions" icon={<HistoryIcon />} />
        </Tabs>
      </Paper>

      <DialogContent dividers>
        {loading ? (
          <Box display="flex" justifyContent="center" my={4}>
            <CircularProgress />
          </Box>
        ) : error ? (
          <Box textAlign="center" my={4}>
            <Typography color="error">{error}</Typography>
          </Box>
        ) : (
          <>
            {activeTab === 0 && renderPreview()}
            {activeTab === 1 && renderMetadata()}
            {activeTab === 2 && renderVersions()}
          </>
        )}
      </DialogContent>
    </Dialog>
  );
};

export default DocumentPreview;
