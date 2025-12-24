import { useRef, useState, useEffect, useMemo, useCallback } from "react";
import { Box } from "@mui/material";

const statusColor = (status, theme) => {
  if (status === "Booked") return theme.palette.success.main;
  if (status === "Hold") return theme.palette.warning.main;
  if (status === "Sold") return theme.palette.text.disabled;
  return theme.palette.primary.main;
};

export default function MapCanvas({
  imageSrc,
  width = 1200,
  height = 800,
  polygons = [],
  theme,
  onViewportChange,
  onPolygonClick,
}) {
  const containerRef = useRef(null);
  const [viewport, setViewport] = useState({ x: 0, y: 0, scale: 1 });
  const [drag, setDrag] = useState({
    active: false,
    originX: 0,
    originY: 0,
    startX: 0,
    startY: 0,
  });

  useEffect(() => {
    onViewportChange?.(viewport);
  }, [viewport, onViewportChange]);

  const onWheel = useCallback(
    (e) => {
      e.preventDefault();
      const delta = -e.deltaY;
      const factor = delta > 0 ? 1.05 : 0.95;
      const nextScale = Math.min(5, Math.max(0.25, viewport.scale * factor));
      setViewport((v) => ({ ...v, scale: nextScale }));
    },
    [viewport.scale]
  );

  const onMouseDown = (e) =>
    setDrag({
      active: true,
      originX: e.clientX,
      originY: e.clientY,
      startX: viewport.x,
      startY: viewport.y,
    });
  const onMouseMove = (e) => {
    if (!drag.active) return;
    const dx = e.clientX - drag.originX;
    const dy = e.clientY - drag.originY;
    setViewport((v) => ({ ...v, x: drag.startX + dx, y: drag.startY + dy }));
  };
  const onMouseUp = () => setDrag((d) => ({ ...d, active: false }));
  const onMouseLeave = () => setDrag((d) => ({ ...d, active: false }));

  const svgPolygons = useMemo(() => polygons || [], [polygons]);

  return (
    <Box
      ref={containerRef}
      sx={{
        position: "relative",
        overflow: "hidden",
        width: "100%",
        height: "100%",
        backgroundColor: "#f7f7f7",
      }}
      onWheel={onWheel}
      onMouseDown={onMouseDown}
      onMouseMove={onMouseMove}
      onMouseUp={onMouseUp}
      onMouseLeave={onMouseLeave}
    >
      <Box
        sx={{
          position: "absolute",
          left: viewport.x,
          top: viewport.y,
          transform: `scale(${viewport.scale})`,
          transformOrigin: "0 0",
        }}
      >
        {imageSrc ? (
          <img
            src={imageSrc}
            alt="site-map"
            width={width}
            height={height}
            draggable={false}
            style={{
              userSelect: "none",
              pointerEvents: "none",
              display: "block",
            }}
          />
        ) : (
          <Box sx={{ width, height }} />
        )}
        <svg
          width={width}
          height={height}
          style={{ position: "absolute", left: 0, top: 0 }}
        >
          {svgPolygons.map((p) => (
            <polygon
              key={p.id}
              points={(p.points || []).map((pt) => `${pt.x},${pt.y}`).join(" ")}
              fill={theme ? `${statusColor(p.status, theme)}22` : "#1976d222"}
              stroke={theme ? statusColor(p.status, theme) : "#1976d2"}
              strokeWidth={2}
              onClick={(e) => {
                e.stopPropagation();
                onPolygonClick?.(p);
              }}
              style={{ cursor: onPolygonClick ? "pointer" : "default" }}
            />
          ))}
        </svg>
      </Box>
    </Box>
  );
}
