import { useEffect, useMemo, useState } from "react";
import { useParams, useSearchParams } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import {
  getCompanyStats,
  getProjectStats,
  requestExportCallable,
  listBuildings,
  getProjects,
  resolveProjectId,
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

export default function KPIsDashboard() {
  const { projectId: projectIdParam } = useParams();
  const { currentUser } = useAuth();
  const orgId = useOrgId() || DEFAULT_COMPANY_ID;
  const [search, setSearch] = useSearchParams();
  const [projectList, setProjectList] = useState([]);

  const [loading, setLoading] = useState(true);
  const [companyStats, setCompanyStats] = useState(null);
  const [projectStats, setProjectStats] = useState(null);
  const [projects, setProjects] = useState([]); // optional list if you want project dropdown
  const [selectedProject, setSelectedProject] = useState(
    projectIdParam || search.get("project") || ""
  );
  const [dateRange, setDateRange] = useState(search.get("range") || "month"); // week|month|all

  useEffect(() => {
    setSearch((prev) => {
      const p = new URLSearchParams(prev);
      if (selectedProject) p.set("project", selectedProject);
      else p.delete("project");
      if (dateRange) p.set("range", dateRange);
      return p;
    });
  }, [selectedProject, dateRange, setSearch]);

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

  useEffect(() => {
    let alive = true;
    (async () => {
      if (!selectedProject) return;
      const resolved = await resolveProjectId(orgId, selectedProject);
      if (alive && resolved && resolved !== selectedProject) {
        setSelectedProject(resolved);
      }
    })();
    return () => {
      alive = false;
    };
  }, [orgId, selectedProject]);

  const refresh = async () => {
    if (!orgId) return;
    setLoading(true);
    try {
      const c = await getCompanyStats(orgId);
      setCompanyStats(c);
      if (selectedProject) {
        const p = await getProjectStats(orgId, selectedProject);
        setProjectStats(p);
      } else {
        setProjectStats(null);
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    refresh();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [orgId, selectedProject, dateRange]);

  const onExport = async (type) => {
    const payload = selectedProject
      ? { type, projectId: selectedProject, from: null, to: null }
      : { type, from: null, to: null };
    const res = await requestExportCallable(orgId, payload);
    if (res?.url) {
      window.open(res.url, "_blank");
    }
  };

  const sales = companyStats?.sales || {};
  const financeCompany = companyStats?.finance || {};
  const financeProject = projectStats?.finance || {};
  const construction = projectStats?.construction || {};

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
        <h2 style={{ margin: 0 }}>KPIs Dashboard</h2>
        <div style={{ marginLeft: "auto", display: "flex", gap: 8 }}>
          <select
            value={selectedProject || ""}
            onChange={(e) => setSelectedProject(e.target.value)}
            style={{ padding: "6px 10px", minWidth: 240 }}
          >
            <option value="">All Projects</option>
            {projectList.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name || p.id}
              </option>
            ))}
          </select>
          <select
            value={dateRange}
            onChange={(e) => setDateRange(e.target.value)}
            style={{ padding: "6px 10px" }}
          >
            <option value="week">This Week</option>
            <option value="month">This Month</option>
            <option value="all">All Time</option>
          </select>
        </div>
      </div>

      {/* Sales KPIs */}
      <div style={{ border: "1px solid #e5e7eb", borderRadius: 8 }}>
        <div
          style={{
            padding: 12,
            borderBottom: "1px solid #e5e7eb",
            background: "#f9fafb",
            display: "flex",
            alignItems: "center",
          }}
        >
          <div style={{ fontWeight: 600, flex: 1 }}>Sales</div>
          <button onClick={() => onExport("sales_funnel")}>Export CSV</button>
        </div>
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "1fr 1fr 1fr 1fr 1fr",
            gap: 12,
            padding: 12,
          }}
        >
          <KpiCard title="Leads - New" value={sales.leadsNew ?? 0} />
          <KpiCard
            title="Leads - In Progress"
            value={sales.leadsInProgress ?? 0}
          />
          <KpiCard title="Leads - Won" value={sales.leadsWon ?? 0} />
          <KpiCard title="Leads - Lost" value={sales.leadsLost ?? 0} />
          <KpiCard
            title="Avg Lead Age (days)"
            value={sales.avgLeadAgeDays ?? 0}
          />
        </div>
        <div style={{ padding: 12 }}>
          <KpiCard
            title="Booking Conversion (%)"
            value={sales.bookingConversionPct ?? 0}
          />
        </div>
      </div>

      {/* Finance KPIs */}
      <div style={{ border: "1px solid #e5e7eb", borderRadius: 8 }}>
        <div
          style={{
            padding: 12,
            borderBottom: "1px solid #e5e7eb",
            background: "#f9fafb",
            display: "flex",
            alignItems: "center",
          }}
        >
          <div style={{ fontWeight: 600, flex: 1 }}>Finance</div>
          <button onClick={() => onExport("finance_receivables")}>
            Export CSV
          </button>
        </div>
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "1fr 1fr 1fr",
            gap: 12,
            padding: 12,
          }}
        >
          <KpiCard
            title="Receivables Due (Week)"
            value={
              (selectedProject
                ? financeProject?.receivablesDueWeek
                : financeCompany?.receivablesDueWeek) ?? 0
            }
          />
          <KpiCard
            title="Receivables Due (Month)"
            value={
              (selectedProject
                ? financeProject?.receivablesDueMonth
                : financeCompany?.receivablesDueMonth) ?? 0
            }
          />
          <KpiCard
            title="Collected This Month"
            value={
              (selectedProject
                ? financeProject?.collectedThisMonth
                : financeCompany?.collectedThisMonth) ?? 0
            }
          />
        </div>
      </div>

      {/* Construction KPIs (project-scoped) */}
      <div style={{ border: "1px solid #e5e7eb", borderRadius: 8 }}>
        <div
          style={{
            padding: 12,
            borderBottom: "1px solid #e5e7eb",
            background: "#f9fafb",
            display: "flex",
            alignItems: "center",
          }}
        >
          <div style={{ fontWeight: 600, flex: 1 }}>
            Construction{" "}
            {selectedProject
              ? `(Project ${selectedProject})`
              : "(Select a project)"}
          </div>
          <button
            disabled={!selectedProject}
            onClick={() => onExport("construction_progress")}
          >
            Export CSV
          </button>
        </div>
        {selectedProject ? (
          <div style={{ display: "grid", gap: 12, padding: 12 }}>
            <KpiCard
              title="Overall Progress (%)"
              value={construction?.overallProgressPct ?? 0}
            />
            <KpiCard
              title="Open Blockers"
              value={construction?.openBlockers ?? 0}
            />
            <div>
              <div style={{ color: "#6b7280", fontSize: 12, marginBottom: 6 }}>
                Progress by Building
              </div>
              <div style={{ display: "grid", gap: 8 }}>
                {Object.entries(construction?.progressByBuilding || {}).map(
                  ([bid, pct]) => (
                    <div
                      key={bid}
                      style={{
                        display: "grid",
                        gridTemplateColumns: "140px 1fr",
                        gap: 8,
                        alignItems: "center",
                      }}
                    >
                      <div style={{ color: "#374151" }}>{bid}</div>
                      <Progressbar pct={Number(pct || 0)} />
                    </div>
                  )
                )}
                {Object.keys(construction?.progressByBuilding || {}).length ===
                  0 && (
                  <div style={{ color: "#6b7280" }}>
                    No building progress available.
                  </div>
                )}
              </div>
            </div>
          </div>
        ) : (
          <div style={{ padding: 12, color: "#6b7280" }}>
            Select a project to view construction KPIs.
          </div>
        )}
      </div>
    </div>
  );
}

function KpiCard({ title, value }) {
  return (
    <div style={{ border: "1px solid #e5e7eb", borderRadius: 8, padding: 12 }}>
      <div style={{ color: "#6b7280", fontSize: 12 }}>{title}</div>
      <div style={{ fontWeight: 700, fontSize: 20 }}>
        {Number(value || 0).toLocaleString()}
      </div>
    </div>
  );
}

function Progressbar({ pct = 0 }) {
  const v = Math.max(0, Math.min(100, Number(pct || 0)));
  return (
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
          width: `${v}%`,
          height: "100%",
          background: v >= 100 ? "#16a34a" : "#2563eb",
        }}
      />
    </div>
  );
}
