import { useEffect, useMemo, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import {
  listBudgets,
  addBudget,
  updateBudget,
  deleteBudget,
  getProjectFinancials,
  getProjects,
  resolveProjectId,
  DEFAULT_COMPANY_ID,
} from "../services/firestore";

export default function ProjectBudgets() {
  const { projectId } = useParams();
  const navigate = useNavigate();
  const { currentUser } = useAuth();
  const orgId = DEFAULT_COMPANY_ID;
  const [resolvedProjectId, setResolvedProjectId] = useState(projectId);
  const [projectList, setProjectList] = useState([]);

  const [loading, setLoading] = useState(true);
  const [items, setItems] = useState([]);
  const [pf, setPf] = useState(null);
  const [form, setForm] = useState({
    category: "",
    amount: "",
    period: "",
    notes: "",
  });
  const [busy, setBusy] = useState(false);

  const totals = useMemo(() => {
    const byCat = {};
    items.forEach((b) => {
      byCat[b.category || "uncategorized"] =
        (byCat[b.category || "uncategorized"] || 0) + Number(b.amount || 0);
    });
    return byCat;
  }, [items]);

  const variance = pf?.variance || {};
  const categoryTotals = pf?.categoryTotals || {};

  const refresh = async () => {
    if (!orgId || !resolvedProjectId) return;
    setLoading(true);
    try {
      const [bs, summary] = await Promise.all([
        listBudgets(orgId, resolvedProjectId),
        getProjectFinancials(orgId, resolvedProjectId),
      ]);
      setItems(bs);
      setPf(summary);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    let alive = true;
    (async () => {
      const id = await resolveProjectId(orgId, projectId);
      if (!alive) return;
      setResolvedProjectId(id || projectId);
      if (id && id !== projectId) {
        navigate(`/projects/${id}/budgets`, { replace: true });
      }
    })();
    return () => {
      alive = false;
    };
  }, [orgId, projectId, navigate]);

  useEffect(() => {
    if (!orgId || !resolvedProjectId) return;
    refresh();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [orgId, resolvedProjectId]);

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

  const submit = async (e) => {
    e.preventDefault();
    if (!form.category || form.amount === "") return;
    setBusy(true);
    try {
      await addBudget(orgId, resolvedProjectId, {
        category: form.category,
        amount: Number(form.amount || 0),
        period: form.period || null,
        notes: form.notes || null,
      });
      setForm({ category: "", amount: "", period: "", notes: "" });
      await refresh();
    } finally {
      setBusy(false);
    }
  };

  const remove = async (id) => {
    if (!id) return;
    setBusy(true);
    try {
      await deleteBudget(orgId, resolvedProjectId, id);
      await refresh();
    } finally {
      setBusy(false);
    }
  };

  if (loading) return <div style={{ padding: 16 }}>Loading...</div>;

  return (
    <div style={{ padding: 16, display: "grid", gap: 16 }}>
      <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
        <h2 style={{ margin: 0, flex: 1 }}>Budgets</h2>
        <select
          value={resolvedProjectId || ""}
          onChange={(e) => {
            const pid = e.target.value;
            if (pid) navigate(`/projects/${pid}/budgets`);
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

      <form
        onSubmit={submit}
        style={{
          display: "grid",
          gap: 8,
          gridTemplateColumns: "1fr 1fr 1fr 1fr auto",
        }}
      >
        <input
          placeholder="Category"
          value={form.category}
          onChange={(e) => setForm((f) => ({ ...f, category: e.target.value }))}
          required
        />
        <input
          placeholder="Amount"
          type="number"
          value={form.amount}
          onChange={(e) => setForm((f) => ({ ...f, amount: e.target.value }))}
          required
        />
        <input
          placeholder="Period (e.g. 2025-10)"
          value={form.period}
          onChange={(e) => setForm((f) => ({ ...f, period: e.target.value }))}
        />
        <input
          placeholder="Notes"
          value={form.notes}
          onChange={(e) => setForm((f) => ({ ...f, notes: e.target.value }))}
        />
        <button disabled={busy} type="submit">
          Add
        </button>
      </form>

      <div style={{ border: "1px solid #e5e7eb", borderRadius: 8 }}>
        <div
          style={{
            padding: 12,
            borderBottom: "1px solid #e5e7eb",
            background: "#f9fafb",
            fontWeight: 600,
          }}
        >
          Budget Items
        </div>
        {items.length === 0 ? (
          <div style={{ padding: 12 }}>No budgets</div>
        ) : (
          <div>
            {items.map((b) => (
              <div
                key={b.id}
                style={{
                  display: "grid",
                  gridTemplateColumns: "1fr 1fr 1fr 1fr auto",
                  padding: 12,
                  borderBottom: "1px solid #f3f4f6",
                }}
              >
                <div>{b.category || "-"}</div>
                <div>{Number(b.amount || 0).toFixed(2)}</div>
                <div>{b.period || "-"}</div>
                <div style={{ color: "#6b7280" }}>{b.notes || "-"}</div>
                <button disabled={busy} onClick={() => remove(b.id)}>
                  Delete
                </button>
              </div>
            ))}
          </div>
        )}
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
          Variance by Category
        </div>
        <div>
          {Object.keys({ ...totals, ...categoryTotals }).length === 0 && (
            <div style={{ padding: 12 }}>No data</div>
          )}
          {Object.keys({ ...totals, ...categoryTotals }).map((cat) => {
            const planned = totals[cat] || 0;
            const actual = categoryTotals[cat] || 0;
            const varAmt =
              variance && variance[cat] != null
                ? variance[cat]
                : planned - actual;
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
                  Planned: {planned.toFixed(2)} | Actual: {actual.toFixed(2)}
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
