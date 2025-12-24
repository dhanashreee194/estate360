import { useEffect, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import {
  getProjectFinancials,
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

export default function FinanceDashboard() {
  const { projectId } = useParams();
  const navigate = useNavigate();
  const { currentUser } = useAuth();
  const orgId = useOrgId() || DEFAULT_COMPANY_ID;
  const [pf, setPf] = useState(null);
  const [loading, setLoading] = useState(true);
  const [projectList, setProjectList] = useState([]);

  const refresh = async () => {
    setLoading(true);
    try {
      const summary = await getProjectFinancials(orgId, projectId);
      setPf(summary);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    let alive = true;
    (async () => {
      if (!projectId) return;
      const resolved = await resolveProjectId(orgId, projectId);
      if (alive && resolved && resolved !== projectId) {
        navigate(`/projects/${resolved}/finance`, { replace: true });
      }
    })();
    return () => {
      alive = false;
    };
  }, [orgId, projectId, navigate]);

  useEffect(() => {
    if (!orgId || !projectId) return;
    refresh();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [orgId, projectId]);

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

  if (loading) return <div style={{ padding: 16 }}>Loading...</div>;

  const total = Number(pf?.totalExpense || 0);
  const categoryTotals = pf?.categoryTotals || {};
  const budgetTotals = pf?.budgetTotals || {};
  const variance = pf?.variance || {};

  return (
    <div style={{ padding: 16, display: "grid", gap: 16 }}>
      <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
        <h2 style={{ margin: 0, flex: 1 }}>Finance Dashboard</h2>
        <select
          value={projectId || ""}
          onChange={(e) => {
            const pid = e.target.value;
            if (pid) navigate(`/projects/${pid}/finance`);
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
      </div>

      <div
        style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 12 }}
      >
        <div
          style={{ border: "1px solid #e5e7eb", borderRadius: 8, padding: 12 }}
        >
          <div style={{ color: "#6b7280" }}>Total Expense</div>
          <div style={{ fontWeight: 700, fontSize: 20 }}>
            {total.toFixed(2)}
          </div>
        </div>
        <div
          style={{ border: "1px solid #e5e7eb", borderRadius: 8, padding: 12 }}
        >
          <div style={{ color: "#6b7280" }}>Planned (sum budgets)</div>
          <div style={{ fontWeight: 700, fontSize: 20 }}>
            {Object.values(budgetTotals)
              .reduce((a, b) => a + Number(b || 0), 0)
              .toFixed(2)}
          </div>
        </div>
        <div
          style={{ border: "1px solid #e5e7eb", borderRadius: 8, padding: 12 }}
        >
          <div style={{ color: "#6b7280" }}>Variance (Planned - Actual)</div>
          <div style={{ fontWeight: 700, fontSize: 20 }}>
            {Object.values(variance)
              .reduce((a, b) => a + Number(b || 0), 0)
              .toFixed(2)}
          </div>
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
          By Category
        </div>
        <div>
          {Object.keys({ ...categoryTotals, ...budgetTotals }).length === 0 && (
            <div style={{ padding: 12 }}>No data</div>
          )}
          {Object.keys({ ...categoryTotals, ...budgetTotals }).map((cat) => {
            const actual = Number(categoryTotals[cat] || 0);
            const planned = Number(budgetTotals[cat] || 0);
            const varAmt = Number(variance[cat] ?? planned - actual);
            const color = varAmt >= 0 ? "#16a34a" : "#dc2626";
            return (
              <div
                key={cat}
                style={{
                  display: "grid",
                  gridTemplateColumns: "1fr 1fr 1fr",
                  padding: 12,
                  borderBottom: "1px solid #f3f4f6",
                }}
              >
                <div>{cat}</div>
                <div>
                  Actual: {actual.toFixed(2)} | Planned: {planned.toFixed(2)}
                </div>
                <div style={{ color }}>Variance: {varAmt.toFixed(2)}</div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
