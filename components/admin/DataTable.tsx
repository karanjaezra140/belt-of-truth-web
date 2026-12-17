"use client";

import { useRouter } from "next/navigation";
import { useDeferredValue, useMemo, useState } from "react";
import { api, errorText } from "@/lib/utils";

export type Column = { key: string; label: string; money?: boolean; date?: boolean; wide?: boolean };
export type Row = { id: string; status?: string; delivery?: string } & Record<
  string,
  string | number | undefined
>;

type Props = {
  columns: Column[];
  rows: Row[];
  empty: string;
  filename: string;
  /** Which row buttons to show. */
  kind?: "orders" | "readers";
};

type Action = { action: string; label: string; confirm?: string };

function actionsFor(kind: Props["kind"], row: Row): Action[] {
  if (kind === "readers") {
    return row.status === "Active"
      ? [{ action: "revoke", label: "Block", confirm: `Stop ${row.email} from reading this book?` }]
      : [{ action: "restore", label: "Unblock" }];
  }
  if (kind !== "orders") return [];
  if (row.status !== "Paid") return [{ action: "check", label: "Check payment" }];
  return [
    ...(row.delivery === "To deliver" ? [{ action: "delivered", label: "Mark delivered" }] : []),
    ...(row.delivery === "Delivered" ? [{ action: "undelivered", label: "Undo delivered" }] : []),
    { action: "email", label: "Resend email" },
  ];
}

const PAGE = 25;

// Spreadsheets run cells starting with these characters as formulas. Visitors
// can type anything into a form, so such cells are exported as plain text.
const csvCell = (value: unknown) => {
  const text = String(value ?? "");
  const safe = typeof value === "string" && /^[=+\-@\t\r]/.test(text) ? `'${text}` : text;
  return `"${safe.replace(/"/g, '""')}"`;
};

const dateText = (value: unknown) =>
  value
    ? new Date(String(value)).toLocaleString("en-KE", {
        dateStyle: "medium",
        timeStyle: "short",
        timeZone: "Africa/Nairobi",
      })
    : "";

export function DataTable({ columns, rows, empty, filename, kind }: Props) {
  const router = useRouter();
  const [query, setQuery] = useState("");
  const [sort, setSort] = useState<{ key: string; up: boolean } | null>(null);
  const [limit, setLimit] = useState(PAGE);
  const [busy, setBusy] = useState("");
  const [message, setMessage] = useState<{ text: string; bad: boolean } | null>(null);
  const search = useDeferredValue(query.trim().toLowerCase());

  const show = (column: Column, row: Row) => {
    const value = row[column.key];
    if (column.date) return dateText(value);
    if (column.money && typeof value === "number") return `KSh ${value.toLocaleString("en-KE")}`;
    return String(value ?? "");
  };

  // One searchable string per row, built once instead of on every keystroke.
  const indexed = useMemo(
    () => rows.map((row) => ({ row, text: Object.values(row).join(" ").toLowerCase() })),
    [rows]
  );
  const visible = useMemo(() => {
    const found = search ? indexed.filter((entry) => entry.text.includes(search)) : indexed;
    const result = found.map((entry) => entry.row);
    if (sort) {
      const direction = sort.up ? 1 : -1;
      result.sort((a, b) => {
        const x = a[sort.key] ?? "";
        const y = b[sort.key] ?? "";
        return direction * (x < y ? -1 : x > y ? 1 : 0);
      });
    }
    return result;
  }, [indexed, search, sort]);

  function exportCsv() {
    const lines = [columns.map((c) => csvCell(c.label)).join(",")];
    for (const row of visible) lines.push(columns.map((c) => csvCell(row[c.key])).join(","));
    // The leading mark makes Excel read names with accents correctly.
    const url = URL.createObjectURL(new Blob(["﻿", lines.join("\r\n")], { type: "text/csv" }));
    const link = document.createElement("a");
    link.href = url;
    link.download = filename;
    link.click();
    URL.revokeObjectURL(url);
  }

  async function act(row: Row, action: Action) {
    if (action.confirm && !confirm(action.confirm)) return;
    setBusy(`${row.id}${action.action}`);
    setMessage(null);
    try {
      const reply = await api<{ message?: string }>("/api/admin/records", {
        json: { action: action.action, id: row.id },
      });
      setMessage({ text: reply.message ?? "Saved.", bad: false });
      router.refresh();
    } catch (reason) {
      setMessage({ text: errorText(reason), bad: true });
    } finally {
      setBusy("");
    }
  }

  if (rows.length === 0) {
    return <p className="rounded-xl border border-dashed border-gray-300 p-8 text-center text-gray-600">{empty}</p>;
  }

  return (
    <div>
      <div className="mb-3 flex flex-wrap items-center gap-3">
        <input
          type="search"
          aria-label="Search"
          placeholder="Search"
          value={query}
          onChange={(event) => {
            setQuery(event.target.value);
            setLimit(PAGE);
          }}
          className="min-w-56 flex-1 rounded-lg border border-gray-300 bg-white px-4 py-2 focus:border-navy-800 focus:outline-none sm:flex-none"
        />
        <button type="button" onClick={exportCsv} className="rounded-lg border border-gray-300 bg-white px-4 py-2 font-semibold text-navy-800 hover:border-navy-800">
          Export CSV
        </button>
        {message && (
          <p role="status" className={message.bad ? "font-semibold text-red-700" : "font-semibold text-green-800"}>
            {message.text}
          </p>
        )}
      </div>

      <div className="overflow-x-auto rounded-xl border border-gray-200 bg-white">
        <table className="w-full text-left text-[15px]">
          <thead className="bg-gray-100">
            <tr>
              {columns.map((column) => (
                <th
                  key={column.key}
                  aria-sort={sort?.key === column.key ? (sort.up ? "ascending" : "descending") : "none"}
                  className="whitespace-nowrap px-4 py-2"
                >
                  <button
                    type="button"
                    onClick={() =>
                      setSort((s) => ({ key: column.key, up: s?.key === column.key ? !s.up : true }))
                    }
                    className="font-bold text-navy-950 hover:underline"
                  >
                    {column.label}
                    {sort?.key === column.key && (sort.up ? " ↑" : " ↓")}
                  </button>
                </th>
              ))}
              {kind && <th className="px-4 py-2 font-bold text-navy-950">Actions</th>}
            </tr>
          </thead>
          <tbody>
            {visible.slice(0, limit).map((row) => (
              <tr key={row.id} className="border-t border-gray-100 align-top hover:bg-navy-800/[0.03]">
                {columns.map((column) => (
                  <td
                    key={column.key}
                    className={
                      column.wide
                        ? "min-w-72 whitespace-pre-line break-words px-4 py-3 text-gray-800"
                        : `whitespace-nowrap px-4 py-3 text-gray-800 ${column.money ? "tabular-nums" : ""}`
                    }
                  >
                    {show(column, row)}
                  </td>
                ))}
                {kind && (
                  <td className="px-4 py-2">
                    <div className="flex gap-2">
                      {actionsFor(kind, row).map((action) => (
                        <button
                          key={action.action}
                          type="button"
                          disabled={busy !== ""}
                          onClick={() => void act(row, action)}
                          className="whitespace-nowrap rounded-lg border border-gray-300 px-3 py-1.5 text-sm font-semibold text-navy-800 hover:border-navy-800 hover:bg-navy-800 hover:text-white disabled:opacity-50"
                        >
                          {busy === `${row.id}${action.action}` ? "Please wait" : action.label}
                        </button>
                      ))}
                    </div>
                  </td>
                )}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className="mt-2 flex items-center justify-between text-sm text-gray-600">
        <span>
          Showing {Math.min(limit, visible.length)} of {visible.length}
        </span>
        {visible.length > limit && (
          <button type="button" onClick={() => setLimit(limit + PAGE * 2)} className="font-bold text-navy-800 underline">
            Show more
          </button>
        )}
      </div>
    </div>
  );
}
