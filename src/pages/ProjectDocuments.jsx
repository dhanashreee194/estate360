import { useState, useEffect } from "react";
import { useParams } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import {
  Box,
  Typography,
  Button,
  Container,
  Paper,
  CircularProgress,
  Snackbar,
  Alert,
  IconButton,
  Tooltip,
} from "@mui/material";
import { Add as AddIcon, Refresh as RefreshIcon } from "@mui/icons-material";
import {
  getProjectDocuments,
  deleteDocument,
} from "../services/documentService";
import DocumentList from "../components/documents/DocumentList";
import DocumentUploader from "../components/documents/DocumentUploader";
import DocumentPreview from "../components/documents/DocumentPreview";

export default function ProjectDocuments() {
  const { projectId } = useParams();
  const { currentUser } = useAuth();

  // State for documents and UI
  const [documents, setDocuments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [previewDocument, setPreviewDocument] = useState(null);
  const [uploadOpen, setUploadOpen] = useState(false);
  const [snackbar, setSnackbar] = useState({
    open: false,
    message: "",
    severity: "success",
  });

  // Fetch documents for the project
  const fetchDocuments = async () => {
    if (!projectId) return;

    setLoading(true);
    try {
      const docs = await getProjectDocuments(projectId);
      setDocuments(docs);
      setError(null);
    } catch (err) {
      console.error("Error fetching documents:", err);
      setError("Failed to load documents. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  // Initial load
  useEffect(() => {
    fetchDocuments();
  }, [projectId]);

  // Handle document upload success
  const handleUploadSuccess = () => {
    setUploadOpen(false);
    fetchDocuments();
    showSnackbar("Document uploaded successfully!", "success");
  };

  // Handle document delete
  const handleDeleteDocument = async (documentId) => {
    if (!window.confirm("Are you sure you want to delete this document?"))
      return;

    try {
      await deleteDocument(documentId);
      fetchDocuments();
      showSnackbar("Document deleted successfully", "success");
    } catch (err) {
      console.error("Error deleting document:", err);
      showSnackbar("Failed to delete document", "error");
    }
  };

  // Show snackbar notification
  const showSnackbar = (message, severity = "info") => {
    setSnackbar({ open: true, message, severity });
  };

  // Close snackbar
  const handleCloseSnackbar = () => {
    setSnackbar((prev) => ({ ...prev, open: false }));
  };

  // Handle document preview
  const handlePreviewDocument = (document) => {
    setPreviewDocument(document);
  };

  // Handle document download
  const handleDownloadDocument = (document) => {
    const link = document.createElement("a");
    link.href = document.downloadURL;
    link.download = document.name;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <Container maxWidth="lg" sx={{ mt: 4, mb: 4 }}>
      <Box
        sx={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          mb: 3,
        }}
      >
        <Typography variant="h4" component="h1">
          Project Documents
        </Typography>
        <Box>
          <Tooltip title="Refresh documents">
            <IconButton
              onClick={fetchDocuments}
              disabled={loading}
              sx={{ mr: 1 }}
            >
              <RefreshIcon />
            </IconButton>
          </Tooltip>
          <Button
            variant="contained"
            startIcon={<AddIcon />}
            onClick={() => setUploadOpen(true)}
            disabled={!currentUser}
          >
            Upload Document
          </Button>
        </Box>
      </Box>

      <Paper sx={{ p: 3, mb: 3 }}>
        {loading ? (
          <Box display="flex" justifyContent="center" p={4}>
            <CircularProgress />
          </Box>
        ) : error ? (
          <Alert severity="error">{error}</Alert>
        ) : (
          <DocumentList
            documents={documents}
            onPreview={handlePreviewDocument}
            onDownload={handleDownloadDocument}
            onDelete={handleDeleteDocument}
            currentUserId={currentUser?.uid}
          />
        )}
      </Paper>

      {/* Document Upload Dialog */}
      {currentUser && (
        <DocumentUploader
          open={uploadOpen}
          onClose={() => setUploadOpen(false)}
          projectId={projectId}
          userId={currentUser.uid}
          onSuccess={handleUploadSuccess}
        />
      )}

      {/* Document Preview Dialog */}
      {previewDocument && (
        <DocumentPreview
          open={!!previewDocument}
          onClose={() => setPreviewDocument(null)}
          document={previewDocument}
        />
      )}

      {/* Snackbar for notifications */}
      <Snackbar
        open={snackbar.open}
        autoHideDuration={6000}
        onClose={handleCloseSnackbar}
        anchorOrigin={{ vertical: "bottom", horizontal: "right" }}
      >
        <Alert
          onClose={handleCloseSnackbar}
          severity={snackbar.severity}
          variant="filled"
          sx={{ width: "100%" }}
        >
          {snackbar.message}
        </Alert>
      </Snackbar>
    </Container>
  );
}
