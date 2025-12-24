import { useState, useEffect, useCallback } from "react";
import { Box, Button, Switch, FormControlLabel } from "@mui/material";

export default function PlotOverlayEditor({
  width = 1200,
  height = 800,
  value = [],
  onChange,
  snap = false,
  onSnapChange,
}) {
  const [points, setPoints] = useState(value || []);
  const [dragIndex, setDragIndex] = useState(-1);

  useEffect(() => {
    setPoints(value || []);
  }, [value]);

  const snapPoint = useCallback(
    (pt) => {
      if (!snap) return pt;
      const grid = 10;
      return {
        x: Math.round(pt.x / grid) * grid,
        y: Math.round(pt.y / grid) * grid,
      };
    },
    [snap]
  );

  const handleSvgClick = (e) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const pt = snapPoint({ x: e.clientX - rect.left, y: e.clientY - rect.top });
    const next = [...points, pt];
    setPoints(next);
    onChange?.(next);
  };

  const handlePointMouseDown = (idx) => (e) => {
    e.stopPropagation();
    setDragIndex(idx);
  };

  const handleMouseMove = (e) => {
    if (dragIndex < 0) return;
    const svg = e.currentTarget.querySelector("svg");
    const rect = svg.getBoundingClientRect();
    const pt = snapPoint({ x: e.clientX - rect.left, y: e.clientY - rect.top });
    const next = points.map((p, i) => (i === dragIndex ? pt : p));
    setPoints(next);
    onChange?.(next);
  };

  const handleMouseUp = () => setDragIndex(-1);
  const removeLast = () => {
    const next = points.slice(0, Math.max(0, points.length - 1));
    setPoints(next);
    onChange?.(next);
  };

  return (
    <Box
      sx={{ position: "relative", width: "100%", height: "100%" }}
      onMouseMove={handleMouseMove}
      onMouseUp={handleMouseUp}
    >
      <Box
        sx={{
          position: "absolute",
          right: 12,
          top: 12,
          display: "flex",
          gap: 1,
          zIndex: 2,
        }}
      >
        <FormControlLabel
          control={
            <Switch
              checked={snap}
              onChange={(e) => onSnapChange?.(e.target.checked)}
            />
          }
          label="Snap"
        />
        <Button
          variant="outlined"
          size="small"
          onClick={removeLast}
          disabled={points.length === 0}
        >
          Remove Last
        </Button>
      </Box>
      <svg
        width={width}
        height={height}
        onClick={handleSvgClick}
        style={{ display: "block" }}
      >
        {points.length >= 2 && (
          <polyline
            points={points.map((pt) => `${pt.x},${pt.y}`).join(" ")}
            fill="none"
            stroke="#1976d2"
            strokeWidth={2}
          />
        )}
        {points.map((pt, idx) => (
          <circle
            key={idx}
            cx={pt.x}
            cy={pt.y}
            r={6}
            fill="#fff"
            stroke="#1976d2"
            strokeWidth={2}
            onMouseDown={handlePointMouseDown(idx)}
          />
        ))}
      </svg>
    </Box>
  );
}
