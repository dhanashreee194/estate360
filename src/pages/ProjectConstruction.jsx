import { useEffect, useMemo, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import {
  listConstructionTemplates,
  listTasks,
  createTask,
  updateTask,
  addTaskUpdate,
  uploadTaskPhoto,
  listBuildings,
  getProjects,
  DEFAULT_COMPANY_ID,
} from "../services/firestore";

function useOrgId() {
  const [orgId, setOrgId] = useState(
    localStorage.getItem("currentCompanyId") || ""
  );
  useEffect(() => {
    const id = localStorage.getItem("currentCompanyId") || "";
    if (id !== orgId) setOrgId(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  return orgId;
}

const StatusBadge = ({ status }) => {
  const color =
    status === "done"
      ? "#16a34a"
      : status === "blocked"
      ? "#dc2626"
      : status === "in_progress"
      ? "#2563eb"
      : "#6b7280";
  return (
    <span
      style={{
        display: "inline-block",
        padding: "2px 8px",
        borderRadius: 999,
        background: "#f3f4f6",
        color,
        fontSize: 12,
        border: `1px solid ${color}20`,
      }}
    >
      {status}
    </span>
  );
};

export default function ProjectConstruction() {
  const { projectId } = useParams();
  const navigate = useNavigate();
  const { currentUser } = useAuth();
  const orgId = useOrgId() || DEFAULT_COMPANY_ID;
  const [projectList, setProjectList] = useState([]);

  const [loading, setLoading] = useState(true);
  const [templates, setTemplates] = useState([]);
  const [buildings, setBuildings] = useState([]);
  const [tasks, setTasks] = useState([]);

  const [filterBuilding, setFilterBuilding] = useState("");
  const [filterPhase, setFilterPhase] = useState("");

  const [drawerOpen, setDrawerOpen] = useState(false);
  const [activeTask, setActiveTask] = useState(null);
  const [updateForm, setUpdateForm] = useState({
    status: "",
    progressPct: "",
    note: "",
  });
  const [updatePhotos, setUpdatePhotos] = useState([]);
  const [busy, setBusy] = useState(false);

  const phasesFromTemplates = useMemo(() => {
    const all = new Set();
    templates.forEach((t) =>
      (t?.phases || []).forEach((p) => p?.name && all.add(p.name))
    );
    return Array.from(all);
  }, [templates]);

  useEffect(() => {
    let mounted = true;
    const load = async () => {
      if (!orgId || !projectId) return;
      setLoading(true);
      try {
        const [t, b] = await Promise.all([
          listConstructionTemplates(orgId, projectId),
          listBuildings(orgId, projectId),
        ]);
        if (!mounted) return;
        setTemplates(t);
        setBuildings(b);
      } finally {
        if (mounted) setLoading(false);
      }
    };
    load();
    return () => {
      mounted = false;
    };
  }, [orgId, projectId]);

  const refreshTasks = async () => {
    const ts = await listTasks(orgId, projectId, {
      buildingId: filterBuilding || null,
      phase: filterPhase || null,
    });
    setTasks(ts);
  };

  useEffect(() => {
    if (!orgId || !projectId) return;
    refreshTasks();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [orgId, projectId, filterBuilding, filterPhase]);

  useEffect(() => {
    let alive = true;
    (async () => {
      if (!currentUser?.uid) return;
      const items = await getProjects(orgId, currentUser.uid);
      if (alive) setProjectList(items);
    })();
    return () => {
      alive = false;
    };
  }, [orgId, currentUser?.uid]);

  const openTask = (task) => {
    setActiveTask(task);
    setUpdateForm({
      status: task?.status || "not_started",
      progressPct: task?.progressPct ?? 0,
      note: "",
    });
    setUpdatePhotos([]);
    setDrawerOpen(true);
  };

  const closeDrawer = () => {
    setDrawerOpen(false);
    setActiveTask(null);
    setUpdateForm({ status: "", progressPct: "", note: "" });
    setUpdatePhotos([]);
  };

  const toggleChecklistItem = async (idx) => {
    if (!activeTask) return;
    const nextChecklist = [...(activeTask.checklist || [])];
    nextChecklist[idx] = {
      ...(nextChecklist[idx] || {}),
      checked: !nextChecklist[idx]?.checked,
    };
    const next = { ...activeTask, checklist: nextChecklist };
    setActiveTask(next);
  };

  const saveChecklist = async () => {
    if (!activeTask) return;
    setBusy(true);
    try {
      await updateTask(orgId, projectId, activeTask.id, {
        checklist: activeTask.checklist || [],
      });
      await refreshTasks();
    } catch (e) {
      console.error("save checklist failed", e);
    } finally {
      setBusy(false);
    }
  };

  const onPhotosSelected = (e) => {
    const files = Array.from(e.target.files || []);
    setUpdatePhotos(files);
  };

  const submitUpdate = async () => {
    if (!activeTask) return;
    setBusy(true);
    try {
      // upload photos
      const uploads = [];
      for (const f of updatePhotos) {
        const u = await uploadTaskPhoto(orgId, projectId, activeTask.id, f);
        uploads.push(u);
      }
      // add task update (Function will roll up into the task)
      await addTaskUpdate(orgId, projectId, activeTask.id, {
        note: updateForm.note || null,
        status: updateForm.status || null,
        progressPct:
          updateForm.progressPct === ""
            ? null
            : Math.max(0, Math.min(100, Number(updateForm.progressPct))),
        photos: uploads,
        assigneeUid: activeTask.assigneeUid || null,
      });
      await refreshTasks();
      closeDrawer();
    } catch (e) {
      console.error("submit update failed", e);
    } finally {
      setBusy(false);
    }
  };

  const quickCreateFromTemplate = async (template) => {
    if (!template) return;
    setBusy(true);
    try {
      // Flatten tasks from the selected template phase into tasks collection (basic)
      for (const phase of template?.phases || []) {
        for (const t of phase?.tasks || []) {
          await createTask(orgId, projectId, {
            title: t?.name || "Task",
            phase: phase?.name || null,
            buildingId: filterBuilding || null,
            checklist: (t?.checklist || []).map((c) => ({
              label: c,
              checked: false,
            })),
            status: "not_started",
            progressPct: 0,
          });
        }
      }
      await refreshTasks();
    } catch (e) {
      console.error("quick create failed", e);
    } finally {
      setBusy(false);
    }
  };

  if (loading) return <div style={{ padding: 16 }}>Loading...</div>;

  return (
    <div style={{ padding: 16, display: "grid", gap: 16 }}>
      <div
        style={{
          display: "flex",
          gap: 8,
          alignItems: "center",
          flexWrap: "wrap",
        }}
      >
        <h2 style={{ margin: 0, flex: 1 }}>Construction</h2>
        <select
          value={projectId || ""}
          onChange={(e) => {
            const pid = e.target.value;
            if (pid) navigate(`/projects/${pid}/construction`);
          }}
          style={{ padding: "6px 10px", minWidth: 240 }}
        >
          <option value="" disabled>
            Select project
          </option>
          {projectList.map((p) => (
            <option key={p.id} value={p.id}>
              {p.name || p.id}
            </option>
          ))}
        </select>
        <div style={{ marginLeft: "auto", display: "flex", gap: 8 }}>
          <select
            value={filterBuilding}
            onChange={(e) => setFilterBuilding(e.target.value)}
            style={{ padding: "6px 10px" }}
          >
            <option value="">All Buildings</option>
            {buildings.map((b) => (
              <option key={b.id} value={b.id}>
                {b.name || b.id}
              </option>
            ))}
          </select>

          <select
            value={filterPhase}
            onChange={(e) => setFilterPhase(e.target.value)}
            style={{ padding: "6px 10px" }}
          >
            <option value="">All Phases</option>
            {phasesFromTemplates.map((p) => (
              <option key={p} value={p}>
                {p}
              </option>
            ))}
          </select>

          <select
            onChange={(e) => {
              const tpl = templates.find((t) => t.id === e.target.value);
              quickCreateFromTemplate(tpl);
              e.target.value = "";
            }}
            defaultValue=""
            style={{ padding: "6px 10px" }}
          >
            <option value="" disabled>
              Add tasks from template...
            </option>
            {templates.map((t) => (
              <option key={t.id} value={t.id}>
                {t.name || t.id}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div style={{ border: "1px solid #e5e7eb", borderRadius: 8 }}>
        <div
          style={{
            padding: 12,
            borderBottom: "1px solid #e5e7eb",
            background: "#f9fafb",
            fontWeight: 600,
          }}
        >
          Tasks {filterPhase ? `– Phase: ${filterPhase}` : ""}{" "}
          {filterBuilding ? `– Building` : ""}
        </div>
        <div>
          {tasks.length === 0 && <div style={{ padding: 12 }}>No tasks</div>}
          {tasks.map((t) => (
            <div
              key={t.id}
              onClick={() => openTask(t)}
              style={{
                padding: 12,
                display: "grid",
                gridTemplateColumns: "1fr auto auto",
                gap: 8,
                alignItems: "center",
                borderBottom: "1px solid #f3f4f6",
                cursor: "pointer",
              }}
            >
              <div>
                <div style={{ fontWeight: 600 }}>{t.title || t.id}</div>
                <div style={{ color: "#6b7280", fontSize: 13 }}>
                  Phase: {t.phase || "-"} • Checklist:{" "}
                  {(t.checklist || []).filter((c) => c.checked).length}/
                  {(t.checklist || []).length}
                </div>
              </div>
              <div>
                <StatusBadge status={t.status || "not_started"} />
              </div>
              <div title={`${t.progressPct ?? 0}%`} style={{ minWidth: 180 }}>
                <div
                  style={{
                    height: 8,
                    background: "#e5e7eb",
                    borderRadius: 999,
                    overflow: "hidden",
                  }}
                >
                  <div
                    style={{
                      width: `${Math.max(
                        0,
                        Math.min(100, Number(t.progressPct || 0))
                      )}%`,
                      height: "100%",
                      background:
                        (t.status === "done" && "#16a34a") ||
                        (t.status === "blocked" && "#dc2626") ||
                        "#2563eb",
                    }}
                  />
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>

      {drawerOpen && activeTask && (
        <div
          style={{
            position: "fixed",
            top: 0,
            right: 0,
            width: "420px",
            height: "100%",
            background: "white",
            borderLeft: "1px solid #e5e7eb",
            boxShadow: "-8px 0 24px rgba(0,0,0,0.06)",
            display: "grid",
            gridTemplateRows: "auto 1fr auto",
            zIndex: 50,
          }}
        >
          <div
            style={{
              padding: 16,
              borderBottom: "1px solid #e5e7eb",
              display: "flex",
              gap: 8,
            }}
          >
            <div style={{ fontWeight: 700, fontSize: 16, flex: 1 }}>
              Task: {activeTask.title || activeTask.id}
            </div>
            <button onClick={closeDrawer}>Close</button>
          </div>

          <div
            style={{ padding: 16, overflow: "auto", display: "grid", gap: 16 }}
          >
            <div>
              <div style={{ color: "#6b7280", fontSize: 12 }}>Status</div>
              <select
                value={updateForm.status}
                onChange={(e) =>
                  setUpdateForm((f) => ({ ...f, status: e.target.value }))
                }
                style={{ padding: "6px 10px", width: "100%" }}
              >
                <option value="not_started">not_started</option>
                <option value="in_progress">in_progress</option>
                <option value="blocked">blocked</option>
                <option value="done">done</option>
              </select>
            </div>

            <div>
              <div style={{ color: "#6b7280", fontSize: 12 }}>Progress %</div>
              <input
                type="number"
                min={0}
                max={100}
                value={updateForm.progressPct}
                onChange={(e) =>
                  setUpdateForm((f) => ({
                    ...f,
                    progressPct:
                      e.target.value === "" ? "" : Number(e.target.value),
                  }))
                }
                style={{ padding: "6px 10px", width: "100%" }}
              />
            </div>

            <div>
              <div style={{ color: "#6b7280", fontSize: 12, marginBottom: 6 }}>
                Checklist
              </div>
              <div style={{ display: "grid", gap: 6 }}>
                {(activeTask.checklist || []).map((c, idx) => (
                  <label
                    key={idx}
                    style={{ display: "flex", gap: 8, alignItems: "center" }}
                  >
                    <input
                      type="checkbox"
                      checked={!!c.checked}
                      onChange={() => toggleChecklistItem(idx)}
                    />
                    <span>{c.label || `Item ${idx + 1}`}</span>
                  </label>
                ))}
              </div>
              <div style={{ marginTop: 8 }}>
                <button disabled={busy} onClick={saveChecklist}>
                  Save checklist
                </button>
              </div>
            </div>

            <div>
              <div style={{ color: "#6b7280", fontSize: 12 }}>Note</div>
              <textarea
                rows={3}
                value={updateForm.note}
                onChange={(e) =>
                  setUpdateForm((f) => ({ ...f, note: e.target.value }))
                }
                style={{ width: "100%", padding: 8 }}
              />
            </div>

            <div>
              <div style={{ color: "#6b7280", fontSize: 12 }}>Photos</div>
              <input
                type="file"
                accept="image/*"
                multiple
                onChange={onPhotosSelected}
              />
              {updatePhotos.length > 0 && (
                <div style={{ color: "#6b7280", fontSize: 12, marginTop: 6 }}>
                  {updatePhotos.length} file(s) selected
                </div>
              )}
            </div>
          </div>

          <div
            style={{
              padding: 16,
              borderTop: "1px solid #e5e7eb",
              display: "flex",
              gap: 8,
            }}
          >
            <button disabled={busy} onClick={submitUpdate}>
              Save update
            </button>
            <button disabled={busy} onClick={closeDrawer}>
              Cancel
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
