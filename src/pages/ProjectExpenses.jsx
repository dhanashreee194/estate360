import { useEffect, useMemo, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import {
  listExpenses,
  addExpense,
  updateExpense,
  deleteExpense,
  uploadExpenseInvoice,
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

// Minimal CSV parse: header row required. Accepts comma-separated, no quoted commas.
function parseCsv(text) {
  const lines = text.split(/\r?\n/).filter((l) => l.trim().length > 0);
  if (lines.length === 0) return { headers: [], rows: [] };
  const headers = lines[0].split(",").map((h) => h.trim());
  const rows = lines.slice(1).map((l) => {
    const parts = l.split(",").map((x) => x.trim());
    const obj = {};
    headers.forEach((h, i) => (obj[h] = parts[i] ?? ""));
    return obj;
  });
  return { headers, rows };
}

export default function ProjectExpenses() {
  const { projectId } = useParams();
  const navigate = useNavigate();
  const { currentUser } = useAuth();
  const orgId = DEFAULT_COMPANY_ID;
  const [resolvedProjectId, setResolvedProjectId] = useState(projectId);
  const [projectList, setProjectList] = useState([]);

  const [loading, setLoading] = useState(true);
  const [items, setItems] = useState([]);
  const [buildings, setBuildings] = useState([]);

  const [filterCategory, setFilterCategory] = useState("");
  const [filterBuilding, setFilterBuilding] = useState("");

  const [form, setForm] = useState({
    vendor: "",
    amount: "",
    category: "",
    buildingId: "",
    notes: "",
    txnDate: "",
  });
  const [invoiceFile, setInvoiceFile] = useState(null);
  const [busy, setBusy] = useState(false);
  const [importBusy, setImportBusy] = useState(false);

  const categories = useMemo(() => {
    const set = new Set();
    items.forEach((e) => set.add(e.category || "uncategorized"));
    return Array.from(set);
  }, [items]);

  const refresh = async () => {
    if (!orgId || !resolvedProjectId) return;
    setLoading(true);
    try {
      const [es, bs] = await Promise.all([
        listExpenses(orgId, resolvedProjectId, {
          category: filterCategory || null,
          buildingId: filterBuilding || null,
        }),
        listBuildings(orgId, resolvedProjectId),
      ]);
      setItems(es);
      setBuildings(bs);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    let alive = true;
    (async () => {
      const id = await resolveProjectId(orgId, projectId);
      if (alive) setResolvedProjectId(id || projectId);
    })();
    return () => {
      alive = false;
    };
  }, [orgId, projectId]);

  useEffect(() => {
    if (!orgId || !resolvedProjectId) return;
    refresh();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [orgId, resolvedProjectId, filterCategory, filterBuilding]);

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
    if (form.amount === "" || !form.category) return;
    setBusy(true);
    try {
      let invoice = null;
      if (invoiceFile) {
        invoice = await uploadExpenseInvoice(
          orgId,
          resolvedProjectId,
          invoiceFile
        );
      }
      await addExpense(orgId, resolvedProjectId, {
        vendor: form.vendor || null,
        amount: Number(form.amount || 0),
        category: form.category || "uncategorized",
        buildingId: form.buildingId || null,
        notes: form.notes || null,
        txnDate: form.txnDate ? new Date(form.txnDate) : null,
        invoice,
      });
      setForm({
        vendor: "",
        amount: "",
        category: "",
        buildingId: "",
        notes: "",
        txnDate: "",
      });
      setInvoiceFile(null);
      await refresh();
    } finally {
      setBusy(false);
    }
  };

  const remove = async (id) => {
    if (!id) return;
    setBusy(true);
    try {
      await deleteExpense(orgId, resolvedProjectId, id);
      await refresh();
    } finally {
      setBusy(false);
    }
  };

  const onImportCsv = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setImportBusy(true);
    try {
      const text = await file.text();
      const { rows } = parseCsv(text);
      for (const row of rows) {
        if (!row.amount || !row.category) continue;
        const amount = Number(row.amount);
        if (Number.isNaN(amount)) continue;
        await addExpense(orgId, resolvedProjectId, {
          vendor: row.vendor || null,
          amount,
          category: row.category || "uncategorized",
          buildingId: row.buildingId || null,
          notes: row.notes || null,
          txnDate: row.txnDate ? new Date(row.txnDate) : null,
          invoice: null,
        });
      }
      await refresh();
    } catch (err) {
      console.error("CSV import failed", err);
    } finally {
      setImportBusy(false);
      e.target.value = "";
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
        <h2 style={{ margin: 0, flex: 1 }}>Expenses</h2>
        <select
          value={resolvedProjectId || ""}
          onChange={(e) => {
            const pid = e.target.value;
            if (pid) navigate(`/projects/${pid}/expenses`);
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
            value={filterCategory}
            onChange={(e) => setFilterCategory(e.target.value)}
          >
            <option value="">All Categories</option>
            {categories.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
          <select
            value={filterBuilding}
            onChange={(e) => setFilterBuilding(e.target.value)}
          >
            <option value="">All Buildings</option>
            {buildings.map((b) => (
              <option key={b.id} value={b.id}>
                {b.name || b.id}
              </option>
            ))}
          </select>
          <label
            style={{
              display: "inline-flex",
              gap: 6,
              alignItems: "center",
              cursor: "pointer",
            }}
          >
            <span>Import CSV</span>
            <input
              type="file"
              accept=".csv,text/csv"
              onChange={onImportCsv}
              style={{ display: "none" }}
            />
          </label>
        </div>
      </div>

      <form
        onSubmit={submit}
        style={{
          display: "grid",
          gap: 8,
          gridTemplateColumns: "1fr 1fr 1fr 1fr 1fr auto",
        }}
      >
        <input
          placeholder="Vendor"
          value={form.vendor}
          onChange={(e) => setForm((f) => ({ ...f, vendor: e.target.value }))}
        />
        <input
          placeholder="Amount"
          type="number"
          value={form.amount}
          onChange={(e) => setForm((f) => ({ ...f, amount: e.target.value }))}
          required
        />
        <input
          placeholder="Category"
          value={form.category}
          onChange={(e) => setForm((f) => ({ ...f, category: e.target.value }))}
          required
        />
        <select
          value={form.buildingId}
          onChange={(e) =>
            setForm((f) => ({ ...f, buildingId: e.target.value }))
          }
        >
          <option value="">No Building</option>
          {buildings.map((b) => (
            <option key={b.id} value={b.id}>
              {b.name || b.id}
            </option>
          ))}
        </select>
        <input
          placeholder="Date (YYYY-MM-DD)"
          value={form.txnDate}
          onChange={(e) => setForm((f) => ({ ...f, txnDate: e.target.value }))}
        />
        <input
          type="file"
          accept="image/*,.pdf"
          onChange={(e) => setInvoiceFile(e.target.files?.[0] || null)}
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
          Expense Items
        </div>
        {items.length === 0 ? (
          <div style={{ padding: 12 }}>No expenses</div>
        ) : (
          <div>
            {items.map((e) => (
              <div
                key={e.id}
                style={{
                  display: "grid",
                  gridTemplateColumns: "1fr 1fr 1fr 1fr 1fr auto",
                  padding: 12,
                  borderBottom: "1px solid #f3f4f6",
                }}
              >
                <div>{e.vendor || "-"}</div>
                <div>{Number(e.amount || 0).toFixed(2)}</div>
                <div>{e.category || "-"}</div>
                <div>{e.buildingId || "-"}</div>
                <div>
                  {e.invoice?.url ? (
                    <a href={e.invoice.url} target="_blank" rel="noreferrer">
                      Invoice
                    </a>
                  ) : (
                    "-"
                  )}
                </div>
                <button disabled={busy} onClick={() => remove(e.id)}>
                  Delete
                </button>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
