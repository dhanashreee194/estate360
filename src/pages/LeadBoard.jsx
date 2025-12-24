import { useEffect, useState, useMemo } from "react";
import {
  Box,
  Paper,
  Typography,
  Select,
  MenuItem,
  Chip,
  Stack,
  Button,
  TextField,
} from "@mui/material";
import { DragDropContext, Droppable, Draggable } from "@hello-pangea/dnd";
import { useAuth } from "../context/AuthContext";
import {
  listLeadsByStage,
  changeLeadStage,
  assignLead,
  addLeadNote,
} from "../services/firestore";

const STAGES = ["New", "Contacted", "Qualified", "Proposal", "Won", "Lost"];

export default function LeadsBoard() {
  const { currentUser } = useAuth();
  const companyId = localStorage.getItem("currentCompanyId") || "";
  const [byStage, setByStage] = useState({});
  const [assigneeFilter, setAssigneeFilter] = useState("all");
  const [projectFilter, setProjectFilter] = useState("all");
  const [loading, setLoading] = useState(false);

  const load = async () => {
    if (!companyId) return;
    setLoading(true);
    try {
      const results = await Promise.all(
        STAGES.map((s) => listLeadsByStage(companyId, s))
      );
      const map = {};
      STAGES.forEach((s, i) => (map[s] = results[i] || []));
      setByStage(map);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, [companyId]);

  const filteredByStage = useMemo(() => {
    const f = {};
    STAGES.forEach((s) => {
      let arr = byStage[s] || [];
      if (assigneeFilter !== "all")
        arr = arr.filter((x) => x.assignedTo === assigneeFilter);
      if (projectFilter !== "all")
        arr = arr.filter((x) => x.interestedProjectId === projectFilter);
      f[s] = arr;
    });
    return f;
  }, [byStage, assigneeFilter, projectFilter]);

  const onDragEnd = async (result) => {
    const { destination, source } = result;
    if (!destination) return;
    const from = source.droppableId;
    const to = destination.droppableId;
    if (from === to) return;
    const col = filteredByStage[from];
    const item = col[source.index];
    await changeLeadStage(companyId, item.id, to, { from });
    await load();
  };

  return (
    <Box sx={{ p: 2 }}>
      <Stack direction="row" spacing={2} sx={{ mb: 2 }}>
        <Select
          value={assigneeFilter}
          onChange={(e) => setAssigneeFilter(e.target.value)}
          size="small"
        >
          <MenuItem value="all">All assignees</MenuItem>
          <MenuItem value={currentUser?.uid || "me"}>Assigned to me</MenuItem>
        </Select>
        <Select
          value={projectFilter}
          onChange={(e) => setProjectFilter(e.target.value)}
          size="small"
        >
          <MenuItem value="all">All projects</MenuItem>
          {/* optionally map project options */}
        </Select>
        <Button size="small" onClick={load} disabled={loading}>
          Refresh
        </Button>
      </Stack>

      <DragDropContext onDragEnd={onDragEnd}>
        <Stack direction="row" spacing={2} sx={{ overflowX: "auto" }}>
          {STAGES.map((stage) => (
            <Droppable droppableId={stage} key={stage}>
              {(provided) => (
                <Paper
                  ref={provided.innerRef}
                  {...provided.droppableProps}
                  sx={{ minWidth: 320, p: 2 }}
                >
                  <Typography variant="h6" sx={{ mb: 1 }}>
                    {stage}
                  </Typography>
                  <Stack spacing={1}>
                    {(filteredByStage[stage] || []).map((lead, index) => (
                      <Draggable
                        draggableId={lead.id}
                        index={index}
                        key={lead.id}
                      >
                        {(dragProps) => (
                          <Paper
                            ref={dragProps.innerRef}
                            {...dragProps.draggableProps}
                            {...dragProps.dragHandleProps}
                            sx={{ p: 1.5 }}
                          >
                            <Typography variant="subtitle2">
                              {lead.name || "(no name)"}
                            </Typography>
                            <Typography
                              variant="caption"
                              color="text.secondary"
                            >
                              {lead.phone || "-"}
                            </Typography>
                            <Stack
                              direction="row"
                              spacing={1}
                              sx={{ mt: 1 }}
                              alignItems="center"
                            >
                              <Chip
                                size="small"
                                label={
                                  lead.assignedTo ? "Assigned" : "Unassigned"
                                }
                              />
                              <Button
                                size="small"
                                onClick={async () => {
                                  await assignLead(
                                    companyId,
                                    lead.id,
                                    lead.assignedTo
                                      ? null
                                      : currentUser?.uid || null
                                  );
                                  await load();
                                }}
                              >
                                {lead.assignedTo ? "Unassign" : "Assign to me"}
                              </Button>
                            </Stack>
                          </Paper>
                        )}
                      </Draggable>
                    ))}
                    {provided.placeholder}
                  </Stack>
                </Paper>
              )}
            </Droppable>
          ))}
        </Stack>
      </DragDropContext>
    </Box>
  );
}
