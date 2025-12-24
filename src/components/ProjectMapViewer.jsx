import { TransformWrapper, TransformComponent } from 'react-zoom-pan-pinch';
import { Box, IconButton, Paper } from '@mui/material';
import { ZoomIn, ZoomOut, RotateLeft, RotateRight } from '@mui/icons-material';

const ProjectMapViewer = ({ mapUrl }) => {
  if (!mapUrl) {
    return (
      <Box
        sx={{
          display: 'flex',
          justifyContent: 'center',
          alignItems: 'center',
          height: '400px',
          bgcolor: 'background.default',
          borderRadius: 1,
        }}
      >
        <Typography color="textSecondary">No map available</Typography>
      </Box>
    );
  }

  const isSvg = mapUrl.toLowerCase().endsWith('.svg');

  return (
    <Paper elevation={3} sx={{ overflow: 'hidden', height: '100%' }}>
      <TransformWrapper
        initialScale={1}
        minScale={0.5}
        maxScale={8}
        wheel={{ step: 0.08 }}
      >
        {({ zoomIn, zoomOut, resetTransform, rotateLeft, rotateRight }) => (
          <Box>
            <Box sx={{ display: 'flex', gap: 1, p: 1, bgcolor: 'grey.100' }}>
              <IconButton onClick={() => zoomIn()} size="small">
                <ZoomIn />
              </IconButton>
              <IconButton onClick={() => zoomOut()} size="small">
                <ZoomOut />
              </IconButton>
              <IconButton onClick={() => resetTransform()} size="small">
                <RotateLeft />
              </IconButton>
              <IconButton onClick={() => rotateLeft()} size="small">
                <RotateLeft />
              </IconButton>
              <IconButton onClick={() => rotateRight()} size="small">
                <RotateRight />
              </IconButton>
            </Box>
            <Box sx={{ height: 'calc(100vh - 200px)', width: '100%' }}>
              <TransformComponent>
                {isSvg ? (
                  <object
                    data={mapUrl}
                    type="image/svg+xml"
                    style={{ width: '100%', height: '100%' }}
                  >
                    Your browser does not support SVGs
                  </object>
                ) : (
                  <img
                    src={mapUrl}
                    alt="Project map"
                    style={{ maxWidth: '100%', maxHeight: '100%' }}
                  />
                )}
              </TransformComponent>
            </Box>
          </Box>
        )}
      </TransformWrapper>
    </Paper>
  );
};

export default ProjectMapViewer;
