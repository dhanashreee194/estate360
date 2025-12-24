import { useState } from 'react';
import { useDropzone } from 'react-dropzone';
import { Box, Button, Typography, CircularProgress } from '@mui/material';
import { storage } from '../services/firebaseConfig';
import { ref, uploadBytesResumable, getDownloadURL } from 'firebase/storage';

const ProjectMapUploader = ({ projectId, onUploadComplete }) => {
  const [uploading, setUploading] = useState(false);
  const [progress, setProgress] = useState(0);

  const onDrop = async (acceptedFiles) => {
    const file = acceptedFiles[0];
    if (!file) return;

    const storageRef = ref(storage, `projects/${projectId}/${file.name}`);
    const uploadTask = uploadBytesResumable(storageRef, file);

    setUploading(true);

    uploadTask.on(
      'state_changed',
      (snapshot) => {
        const progress = (snapshot.bytesTransferred / snapshot.totalBytes) * 100;
        setProgress(progress);
      },
      (error) => {
        console.error('Upload failed:', error);
        setUploading(false);
      },
      async () => {
        const downloadURL = await getDownloadURL(uploadTask.snapshot.ref);
        onUploadComplete(downloadURL);
        setUploading(false);
      }
    );
  };

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    accept: {
      'image/*': ['.jpeg', '.jpg', '.png', '.svg']
    },
    maxFiles: 1,
    disabled: uploading
  });

  return (
    <Box
      {...getRootProps()}
      sx={{
        border: '2px dashed #ccc',
        borderRadius: 2,
        p: 4,
        textAlign: 'center',
        cursor: uploading ? 'default' : 'pointer',
        bgcolor: isDragActive ? 'action.hover' : 'background.paper',
        '&:hover': {
          bgcolor: !uploading ? 'action.hover' : 'background.paper'
        }
      }}
    >
      <input {...getInputProps()} />
      {uploading ? (
        <Box>
          <CircularProgress variant="determinate" value={progress} />
          <Typography>Uploading: {Math.round(progress)}%</Typography>
        </Box>
      ) : (
        <Box>
          <Typography>
            {isDragActive
              ? 'Drop the map file here...'
              : 'Drag and drop a map file here, or click to select a file'}
          </Typography>
          <Typography variant="caption" color="textSecondary">
            (Supports: .jpeg, .jpg, .png, .svg)
          </Typography>
        </Box>
      )}
    </Box>
  );
};

export default ProjectMapUploader;
