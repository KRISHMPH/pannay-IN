"use client";

import { FormEvent, useCallback, useEffect, useState } from "react";

const tabs = ["Overview", "Notes", "Orders", "Users", "Payouts", "Logs"] as const;
type Tab = (typeof tabs)[number];
type Scalar = string | number | null;
type Row = Record<string, Scalar>;

interface Overview {
  users: number;
  notes: Array<{ status: string; total: number }>;
  paid_orders: number;
  gross_revenue: number;
  wallet_balances: number;
  pending_payouts: number;
  pending_payout_amount: number;
}

interface SearchResult {
  type: string;
  id: string;
  label: string;
  detail: string;
}

function isRow(value: unknown): value is Row {
  return Boolean(
    value &&
      typeof value === "object" &&
      !Array.isArray(value) &&
      Object.values(value).every(
        (item) => item === null || typeof item === "string" || typeof item === "number"
      )
  );
}

function formatValue(value: Scalar): string {
  if (value === null) return "—";
  if (typeof value === "number") return String(value);
  return value;
}

function Button({
  children,
  onClick,
  secondary = false,
  disabled = false,
  type = "button",
}: {
  children: React.ReactNode;
  onClick: () => void;
  secondary?: boolean;
  disabled?: boolean;
  type?: "button" | "submit";
}) {
  return (
    <button
      type={type}
      onClick={onClick}
      disabled={disabled}
      className={`rounded-lg px-3 py-2 text-sm font-medium transition disabled:opacity-50 ${
        secondary
          ? "border border-gray-700 bg-gray-900 text-gray-200 hover:bg-gray-800"
          : "bg-cyan-500 text-gray-950 hover:bg-cyan-400"
      }`}
    >
      {children}
    </button>
  );
}

export default function AdminPanel({ adminId }: { adminId: string }) {
  const [tab, setTab] = useState<Tab>("Overview");
  const [rows, setRows] = useState<Row[]>([]);
  const [overview, setOverview] = useState<Overview | null>(null);
  const [search, setSearch] = useState<SearchResult[]>([]);
  const [query, setQuery] = useState("");
  const [noteStatus, setNoteStatus] = useState("all");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const fetchJson = useCallback(async (url: string, init?: RequestInit) => {
    const response = await fetch(url, init);
    const data: unknown = await response.json();
    if (!response.ok) {
      const message =
        data && typeof data === "object" && "error" in data && typeof data.error === "string"
          ? data.error
          : "Request failed.";
      throw new Error(message);
    }
    return data as Record<string, unknown>;
  }, []);

  const loadTab = useCallback(async () => {
    setBusy(true);
    setError("");
    try {
      if (tab === "Overview") {
        const data = await fetchJson("/api/admin/overview");
        setOverview(data.totals as Overview);
        setSearch(data.search as SearchResult[]);
        setRows([]);
      } else {
        const paths: Record<Exclude<Tab, "Overview">, string> = {
          Notes: `/api/admin/notes${noteStatus === "all" ? "" : `?status=${encodeURIComponent(noteStatus)}`}`,
          Orders: "/api/admin/orders",
          Users: "/api/admin/users",
          Payouts: "/api/admin/payouts",
          Logs: "/api/admin/audit",
        };
        const data = await fetchJson(paths[tab]);
        const listKey: Record<Exclude<Tab, "Overview">, string> = {
          Notes: "notes",
          Orders: "orders",
          Users: "users",
          Payouts: "payouts",
          Logs: "logs",
        };
        const values = data[listKey[tab]];
        setRows(Array.isArray(values) ? values.filter(isRow) : []);
      }
    } catch (loadError) {
      setError(loadError instanceof Error ? loadError.message : "Unable to load admin data.");
    } finally {
      setBusy(false);
    }
  }, [fetchJson, noteStatus, tab]);

  useEffect(() => {
    void loadTab();
  }, [loadTab]);

  async function mutate(url: string, body: Record<string, string | number>) {
    setBusy(true);
    setError("");
    try {
      await fetchJson(url, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      await loadTab();
    } catch (mutationError) {
      setError(mutationError instanceof Error ? mutationError.message : "Update failed.");
    } finally {
      setBusy(false);
    }
  }

  async function searchOverview(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setError("");
    try {
      const data = await fetchJson(`/api/admin/overview?q=${encodeURIComponent(query)}`);
      setOverview(data.totals as Overview);
      setSearch(data.search as SearchResult[]);
    } catch (searchError) {
      setError(searchError instanceof Error ? searchError.message : "Search failed.");
    } finally {
      setBusy(false);
    }
  }

  function noteAction(id: string, action: string) {
    if (action === "reject" && !window.confirm("Reject this note?")) return;
    if (action === "hide" && !window.confirm("Hide this note from the marketplace?")) return;
    let body: Record<string, string | number> = { action };
    if (action === "reject") {
      const reason = window.prompt("Rejection reason:");
      if (!reason?.trim()) return;
      body = { action, rejection_reason: reason.trim() };
    }
    if (action === "edit") {
      const title = window.prompt("New title:");
      if (title === null || !title.trim()) return;
      const priceText = window.prompt("New price (integer INR):");
      if (priceText === null || !/^\d+$/.test(priceText)) return;
      const category = window.prompt("New category:");
      if (category === null || !category.trim()) return;
      body = { action, title: title.trim(), price: Number(priceText), category: category.trim() };
    }
    void mutate(`/api/admin/notes/${encodeURIComponent(id)}`, body);
  }

  function orderAction(id: string, action: string) {
    if (action === "refund" && !window.confirm("Refund this order and revoke download access?")) return;
    if (action === "mark_paid" && !window.confirm("Mark this order paid and credit the seller?")) return;
    if (action === "reset_downloads" && !window.confirm("Reset this order's download counter?")) return;
    const body: Record<string, string | number> = { action };
    if (action === "mark_paid") {
      const payment_ref = window.prompt("Payment reference (optional):");
      if (payment_ref === null) return;
      if (payment_ref.trim()) body.payment_ref = payment_ref.trim();
    }
    void mutate(`/api/admin/orders/${encodeURIComponent(id)}`, body);
  }

  function payoutAction(id: string, action: "mark_paid" | "reject") {
    if (action === "mark_paid" && !window.confirm("Mark this payout as paid?")) return;
    if (action === "reject" && !window.confirm("Reject this payout and return its amount to the wallet?")) return;
    if (action === "mark_paid") {
      const utr_number = window.prompt("UTR number:");
      if (!utr_number?.trim()) return;
      void mutate(`/api/admin/payouts/${encodeURIComponent(id)}`, { action, utr_number: utr_number.trim() });
    } else {
      const admin_note = window.prompt("Admin note:");
      if (!admin_note?.trim()) return;
      void mutate(`/api/admin/payouts/${encodeURIComponent(id)}`, { action, admin_note: admin_note.trim() });
    }
  }

  function renderRow(row: Row, index: number) {
    const id = typeof row.id === "string" ? row.id : "";
    const actions: React.ReactNode[] = [];

    if (tab === "Notes" && id) {
      actions.push(
        <a
          key="preview"
          href={`/api/admin/notes/${encodeURIComponent(id)}/preview`}
          target="_blank"
          rel="noreferrer"
          className="rounded-lg border border-gray-700 px-3 py-2 text-sm text-cyan-300"
        >
          Preview PDF
        </a>
      );
      if (row.status !== "approved") actions.push(<Button key="approve" secondary onClick={() => noteAction(id, "approve")}>Approve</Button>);
      if (row.status !== "rejected") actions.push(<Button key="reject" secondary onClick={() => noteAction(id, "reject")}>Reject</Button>);
      if (row.status !== "hidden") actions.push(<Button key="hide" secondary onClick={() => noteAction(id, "hide")}>Hide</Button>);
      actions.push(<Button key="featured" secondary onClick={() => noteAction(id, "toggle_featured")}>{row.is_featured === 1 ? "Unfeature" : "Feature"}</Button>);
      actions.push(<Button key="edit" secondary onClick={() => noteAction(id, "edit")}>Edit details</Button>);
    }

    if (tab === "Orders" && id) {
      if (row.status !== "paid") actions.push(<Button key="paid" onClick={() => orderAction(id, "mark_paid")}>Mark paid</Button>);
      if (row.status === "paid") actions.push(<Button key="refund" secondary onClick={() => orderAction(id, "refund")}>Refund</Button>);
      actions.push(<Button key="downloads" secondary onClick={() => orderAction(id, "reset_downloads")}>Reset downloads</Button>);
    }

    if (tab === "Users" && id) {
      const blocked = row.is_blocked === 1;
      actions.push(
        <Button
          key="block"
          secondary
          disabled={id === adminId && !blocked}
          onClick={() => {
            const action = blocked ? "unblock" : "block";
            if (action === "block" && !window.confirm("Block this user's access?")) return;
            void mutate(`/api/admin/users/${encodeURIComponent(id)}`, { action });
          }}
        >
          {blocked ? "Unblock" : "Block"}
        </Button>
      );
    }

    if (tab === "Payouts" && id && row.status === "pending") {
      actions.push(<Button key="pay" onClick={() => payoutAction(id, "mark_paid")}>Mark paid</Button>);
      actions.push(<Button key="reject" secondary onClick={() => payoutAction(id, "reject")}>Reject</Button>);
    }

    const title =
      typeof row.title === "string" ? row.title :
      typeof row.note_title === "string" ? row.note_title :
      typeof row.full_name === "string" ? row.full_name :
      typeof row.email === "string" ? row.email :
      typeof row.id === "string" ? row.id : `Record ${index + 1}`;

    const hiddenKeys = new Set(["id", "title", "note_title", "full_name"]);
    return (
      <article key={id || index} className="rounded-xl border border-gray-800 bg-[#111827] p-4">
        <div className="mb-3 flex flex-wrap items-start justify-between gap-2">
          <h3 className="min-w-0 break-words font-semibold">{title}</h3>
          {typeof row.status === "string" && (
            <span className="rounded-full bg-gray-800 px-2.5 py-1 text-xs text-cyan-200">{row.status}</span>
          )}
        </div>
        <dl className="grid grid-cols-1 gap-x-4 gap-y-2 text-sm sm:grid-cols-2">
          {Object.entries(row)
            .filter(([key]) => !hiddenKeys.has(key))
            .map(([key, value]) => (
              <div key={key} className="min-w-0">
                <dt className="text-xs capitalize text-gray-500">{key.replaceAll("_", " ")}</dt>
                <dd className="break-all text-gray-300">{formatValue(value)}</dd>
              </div>
            ))}
        </dl>
        {actions.length > 0 && <div className="mt-4 flex flex-wrap gap-2">{actions}</div>}
      </article>
    );
  }

  return (
    <section className="space-y-5">
      <header className="space-y-1">
        <p className="text-sm font-medium text-cyan-300">PANNAY.IN / ADMIN</p>
        <h1 className="text-2xl font-bold sm:text-3xl">Admin panel</h1>
      </header>

      <nav className="grid grid-cols-3 gap-2 sm:grid-cols-6" aria-label="Admin sections">
        {tabs.map((item) => (
          <button
            key={item}
            type="button"
            onClick={() => setTab(item)}
            className={`rounded-xl border px-2 py-3 text-sm font-medium ${
              tab === item
                ? "border-cyan-500/60 bg-cyan-500/10 text-cyan-200"
                : "border-gray-800 bg-[#111827] text-gray-400"
            }`}
          >
            {item}
          </button>
        ))}
      </nav>

      {tab === "Overview" && (
        <div className="space-y-4">
          {overview && (
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
              {[
                ["Users", overview.users],
                ["Paid orders", overview.paid_orders],
                ["Gross revenue", `₹${overview.gross_revenue}`],
                ["Wallet balances", `₹${overview.wallet_balances}`],
                ["Pending payouts", overview.pending_payouts],
                ["Payout amount", `₹${overview.pending_payout_amount}`],
              ].map(([label, value]) => (
                <div key={label} className="rounded-xl border border-gray-800 bg-[#111827] p-4">
                  <p className="text-xs text-gray-400">{label}</p>
                  <p className="mt-1 break-words text-xl font-bold">{value}</p>
                </div>
              ))}
            </div>
          )}
          {overview && (
            <div className="rounded-xl border border-gray-800 bg-[#111827] p-4">
              <h2 className="mb-2 font-semibold">Notes by status</h2>
              <div className="flex flex-wrap gap-2">
                {overview.notes.map((item) => (
                  <span key={item.status} className="rounded-lg bg-gray-900 px-3 py-2 text-sm">
                    {item.status}: {item.total}
                  </span>
                ))}
              </div>
            </div>
          )}
          <form onSubmit={searchOverview} className="flex gap-2">
            <input
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Search email, order, payment ref, note"
              className="min-w-0 flex-1 rounded-lg border border-gray-700 bg-[#070B14] px-3 py-2.5 text-sm outline-none focus:border-cyan-400"
            />
            <Button type="submit" onClick={() => undefined}>Search</Button>
          </form>
          {search.length > 0 && (
            <div className="space-y-2">
              {search.map((item) => (
                <article key={`${item.type}-${item.id}`} className="rounded-xl border border-gray-800 bg-[#111827] p-3">
                  <p className="break-words font-medium">{item.label}</p>
                  <p className="break-all text-sm text-gray-400">{item.type} · {item.detail}</p>
                </article>
              ))}
            </div>
          )}
        </div>
      )}

      {tab === "Notes" && (
        <label className="flex flex-col gap-2 text-sm text-gray-400 sm:flex-row sm:items-center">
          Filter notes
          <select
            value={noteStatus}
            onChange={(event) => setNoteStatus(event.target.value)}
            className="rounded-lg border border-gray-700 bg-[#070B14] px-3 py-2 text-gray-100"
          >
            <option value="all">All statuses</option>
            <option value="pending">Pending</option>
            <option value="approved">Approved</option>
            <option value="rejected">Rejected</option>
            <option value="hidden">Hidden</option>
          </select>
        </label>
      )}

      {error && <p role="alert" className="rounded-lg border border-red-500/30 bg-red-500/10 p-3 text-sm text-red-300">{error}</p>}
      {busy && <p className="text-sm text-gray-400">Loading…</p>}
      {tab !== "Overview" && (
        rows.length ? (
          <div className="space-y-3">{rows.map(renderRow)}</div>
        ) : !busy ? (
          <p className="rounded-xl border border-gray-800 bg-[#111827] p-5 text-sm text-gray-400">No records found.</p>
        ) : null
      )}
    </section>
  );
}
