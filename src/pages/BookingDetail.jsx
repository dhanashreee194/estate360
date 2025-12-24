import { useEffect, useMemo, useState } from "react";
import { useParams } from "react-router-dom";
import {
  getBookingById,
  listInvoices,
  listReceipts,
  createCheckoutCallable,
  generateReceiptPdfCallable,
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

async function ensureRazorpayCheckout() {
  const src = "https://checkout.razorpay.com/v1/checkout.js";
  if (document.querySelector(`script[src='${src}']`)) return;
  await new Promise((resolve, reject) => {
    const s = document.createElement("script");
    s.src = src;
    s.onload = resolve;
    s.onerror = reject;
    document.body.appendChild(s);
  });
}

export default function BookingDetail() {
  const { bookingId } = useParams();
  const orgId = useOrgId();
  const [booking, setBooking] = useState(null);
  const [loading, setLoading] = useState(true);
  const [invoices, setInvoices] = useState([]);
  const [activeInvoiceId, setActiveInvoiceId] = useState(null);
  const [receipts, setReceipts] = useState([]);
  const [busy, setBusy] = useState(false);

  const activeInvoice = useMemo(
    () => invoices.find((i) => i.id === activeInvoiceId) || null,
    [invoices, activeInvoiceId]
  );

  useEffect(() => {
    let mounted = true;
    const run = async () => {
      if (!orgId || !bookingId) return;
      setLoading(true);
      try {
        const b = await getBookingById(orgId, bookingId);
        if (!mounted) return;
        setBooking(b);
        const invs = await listInvoices(orgId, bookingId);
        if (!mounted) return;
        setInvoices(invs);
        if (invs.length > 0) setActiveInvoiceId(invs[0].id);
      } finally {
        if (mounted) setLoading(false);
      }
    };
    run();
    return () => {
      mounted = false;
    };
  }, [orgId, bookingId]);

  useEffect(() => {
    let mounted = true;
    const run = async () => {
      if (!orgId || !bookingId || !activeInvoiceId) return;
      const r = await listReceipts(orgId, bookingId, activeInvoiceId);
      if (mounted) setReceipts(r);
    };
    run();
    return () => {
      mounted = false;
    };
  }, [orgId, bookingId, activeInvoiceId]);

  const handlePay = async (invoice) => {
    try {
      setBusy(true);
      await ensureRazorpayCheckout();
      const idem = `${invoice.id}-${Date.now()}`;
      const res = await createCheckoutCallable(
        orgId,
        bookingId,
        invoice.id,
        Number(invoice.amountDue || 0),
        invoice.currency || "INR",
        idem
      );
      const keyId = res?.keyId;
      const orderId = res?.orderId;
      if (!window.Razorpay || !keyId || !orderId) return;

      const rz = new window.Razorpay({
        key: keyId,
        order_id: orderId,
        name: "Raut Estates",
        description: invoice.title || "Invoice Payment",
        notes: { companyId: orgId, bookingId, invoiceId: invoice.id },
        theme: { color: "#0ea5e9" },
      });

      rz.open();
    } catch (e) {
      console.error("checkout failed", e);
    } finally {
      setBusy(false);
    }
  };

  const handleGenerateReceiptPdf = async (receiptId) => {
    try {
      setBusy(true);
      const out = await generateReceiptPdfCallable(
        orgId,
        bookingId,
        activeInvoiceId,
        receiptId
      );
      if (out?.url) window.open(out.url, "_blank");
    } catch (e) {
      console.error("generate pdf failed", e);
    } finally {
      setBusy(false);
    }
  };

  if (loading) return <div style={{ padding: 16 }}>Loading...</div>;
  if (!booking) return <div style={{ padding: 16 }}>Not found</div>;

  return (
    <div style={{ padding: 16, display: "grid", gap: 16 }}>
      <div>
        <h2>Booking</h2>
        <div>Id: {bookingId}</div>
        <div>Project: {booking.projectId}</div>
        <div>Plot: {booking.plotId}</div>
        <div>Status: {booking.status}</div>
      </div>

      <div>
        <h3>Invoices</h3>
        {invoices.length === 0 && <div>No invoices</div>}

        {invoices.length > 0 && (
          <div style={{ display: "grid", gap: 8 }}>
            <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
              {invoices.map((inv) => (
                <button
                  key={inv.id}
                  onClick={() => setActiveInvoiceId(inv.id)}
                  style={{
                    padding: "6px 10px",
                    borderRadius: 6,
                    border:
                      activeInvoiceId === inv.id
                        ? "2px solid #0ea5e9"
                        : "1px solid #ddd",
                    background: "white",
                    cursor: "pointer",
                  }}
                >
                  {inv.title || inv.id}
                </button>
              ))}
            </div>

            {activeInvoice && (
              <div
                style={{
                  border: "1px solid #eee",
                  borderRadius: 8,
                  padding: 12,
                }}
              >
                <div style={{ display: "grid", gap: 6 }}>
                  <div>Title: {activeInvoice.title || "Invoice"}</div>
                  <div>
                    Amount Due:{" "}
                    {(Number(activeInvoice.amountDue || 0) / 100).toFixed(2)}{" "}
                    {activeInvoice.currency || "INR"}
                  </div>
                  <div>Status: {activeInvoice.status}</div>
                  <div>Order: {activeInvoice.razorpayOrderId || "-"}</div>
                </div>

                <div style={{ marginTop: 12, display: "flex", gap: 8 }}>
                  <button
                    disabled={busy || activeInvoice.status === "paid"}
                    onClick={() => handlePay(activeInvoice)}
                  >
                    Pay via Razorpay
                  </button>
                </div>

                <div style={{ marginTop: 16 }}>
                  <h4>Receipts</h4>
                  {receipts.length === 0 && <div>No receipts yet</div>}
                  {receipts.map((r) => (
                    <div
                      key={r.id}
                      style={{
                        display: "flex",
                        gap: 8,
                        alignItems: "center",
                        padding: "6px 0",
                        borderBottom: "1px solid #f3f4f6",
                      }}
                    >
                      <div style={{ flex: 1 }}>
                        <div>
                          Amount: {(Number(r.amount || 0) / 100).toFixed(2)}{" "}
                          {r.currency || "INR"}
                        </div>
                        <div>Payment: {r.paymentId || "-"}</div>
                        <div>Status: {r.status}</div>
                      </div>
                      {r.pdfUrl ? (
                        <a href={r.pdfUrl} target="_blank" rel="noreferrer">
                          Open PDF
                        </a>
                      ) : (
                        <button
                          disabled={busy}
                          onClick={() => handleGenerateReceiptPdf(r.id)}
                        >
                          Generate PDF
                        </button>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
