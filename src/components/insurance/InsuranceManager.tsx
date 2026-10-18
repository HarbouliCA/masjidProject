"use client";

import { useState } from "react";
import {
  useInsurance,
  derivedStatus,
  isExpiringSoon,
  archiveInsurance,
  unarchiveInsurance,
  deleteInsurancePermanent,
  type Insurance,
} from "@/lib/insurance";
import { formatDate } from "@/lib/dates";
import { matchesSearch } from "@/lib/search";
import { SearchInput } from "../SearchInput";
import { ConfirmDialog } from "../ConfirmDialog";
import { useSubmit } from "../forms/useSubmit";
import type { Dictionary } from "@/i18n";
import { InsuranceForm } from "./InsuranceForm";

type StatusFilter = "all" | "active" | "expired";

export function InsuranceManager({ t }: { t: Dictionary }) {
  const { data = [], isLoading, isError, refetch } = useInsurance();
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<Insurance | null>(null);
  const [showArchived, setShowArchived] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("all");
  const [confirm, setConfirm] = useState<{ kind: "archive" | "permanent"; row: Insurance } | null>(
    null
  );
  const { busy, runAndInvalidate } = useSubmit();

  const archivedCount = data.filter((r) => r.isActive === false).length;

  const visible = data
    .filter((r) => {
      const activeMatch = showArchived ? r.isActive === false : r.isActive !== false;
      const searchMatch = matchesSearch(
        searchQuery,
        `${r.fullName} ${r.identificationNumber} ${r.mobileNumber}`
      );
      const statusMatch = statusFilter === "all" || derivedStatus(r) === statusFilter;
      return activeMatch && searchMatch && statusMatch;
    })
    .sort((a, b) => a.endDate.toMillis() - b.endDate.toMillis());

  function openAdd() {
    setEditing(null);
    setFormOpen(true);
  }

  function openEdit(row: Insurance) {
    setEditing(row);
    setFormOpen(true);
  }

  async function confirmAction() {
    if (!confirm) return;
    await runAndInvalidate(async () => {
      if (confirm.kind === "archive") {
        await archiveInsurance(confirm.row.id);
      } else {
        await deleteInsurancePermanent(confirm.row.id);
      }
      setConfirm(null);
    });
  }

  async function restore(row: Insurance) {
    await runAndInvalidate(async () => {
      await unarchiveInsurance(row.id);
    });
  }

  return (
    <section className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          {archivedCount > 0 && (
            <button
              type="button"
              onClick={() => setShowArchived((v) => !v)}
              className="rounded-lg border border-nour-gold-300/60 px-4 py-2 text-sm text-muted hover:text-nour-gold-600"
            >
              {showArchived ? t.hideArchived : `${t.showArchived} (${archivedCount})`}
            </button>
          )}
          <SearchInput t={t} value={searchQuery} onChange={setSearchQuery} placeholder={t.searchInsurance} />
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value as StatusFilter)}
            className="rounded-lg border border-nour-gold-300/60 bg-surface px-3 py-2 text-sm focus:border-nour-gold-500 focus:outline-none"
            aria-label={t.status}
          >
            <option value="all">{t.all}</option>
            <option value="active">{t.status_active}</option>
            <option value="expired">{t.status_expired}</option>
          </select>
        </div>
        <div className="flex items-center gap-2">
          {!showArchived && (
            <button
              type="button"
              onClick={openAdd}
              className="rounded-lg bg-primary px-4 py-2 text-sm text-primary-foreground"
            >
              {t.add}
            </button>
          )}
        </div>
      </div>

      {isLoading ? (
        <p className="py-12 text-center text-sm text-nour-stone-400">{t.loading}</p>
      ) : isError ? (
        <div className="rounded-xl border border-nour-gold-300/40 bg-surface py-12 text-center">
          <p className="text-sm text-danger">{t.error}</p>
          <button
            type="button"
            onClick={() => refetch()}
            className="mt-3 rounded-lg border border-nour-gold-300/60 px-4 py-2 text-sm text-muted hover:text-nour-gold-600"
          >
            {t.retry}
          </button>
        </div>
      ) : visible.length === 0 ? (
        <div className="rounded-xl border border-nour-gold-300/40 bg-surface py-12 text-center">
          <p className="text-sm text-nour-stone-400">{t.emptyState}</p>
        </div>
      ) : (
        <>
          <p className="mb-2 text-xs text-nour-stone-400">
            {visible.length} {t.results}
          </p>
          <div className="overflow-x-auto rounded-xl border border-nour-gold-300/40 bg-surface">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-nour-gold-300/40 text-nour-stone-400">
                  <th className="px-4 py-3 text-start font-medium">{t.fullName}</th>
                  <th className="px-4 py-3 text-start font-medium">{t.identificationNumber}</th>
                  <th className="px-4 py-3 text-start font-medium">{t.registrationDate}</th>
                  <th className="px-4 py-3 text-start font-medium">{t.endOfRegistration}</th>
                  <th className="px-4 py-3 text-start font-medium">{t.mobileNumber}</th>
                  <th className="px-4 py-3 text-start font-medium">{t.actions}</th>
                </tr>
              </thead>
              <tbody>
                {visible.map((r) => {
                  const expired = derivedStatus(r) === "expired";
                  const soon = !expired && isExpiringSoon(r);
                  return (
                    <tr key={r.id} className="border-b border-nour-gold-300/20 last:border-0">
                      <td className="px-4 py-3">
                        <span dir="auto">{r.fullName}</span>
                        {r.isActive === false && (
                          <span className="ms-2 rounded bg-warning/20 px-1.5 py-0.5 text-xs text-warning">
                            {t.archived}
                          </span>
                        )}
                      </td>
                      <td className="px-4 py-3" dir="ltr">
                        {r.identificationNumber}
                      </td>
                      <td className="px-4 py-3">{formatDate(r.registrationDate.toDate())}</td>
                      <td className="px-4 py-3">
                        <span className={expired ? "text-danger" : undefined}>
                          {formatDate(r.endDate.toDate())}
                        </span>
                        {soon && (
                          <span className="ms-2 rounded bg-warning/20 px-1.5 py-0.5 text-xs text-warning">
                            {t.expiringSoon}
                          </span>
                        )}
                      </td>
                      <td className="px-4 py-3" dir="ltr">
                        {r.mobileNumber || "—"}
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-2">
                          {r.isActive !== false ? (
                            <>
                              <button
                                type="button"
                                onClick={() => openEdit(r)}
                                className="rounded-lg border border-nour-gold-300/60 px-2.5 py-1 text-sm text-muted hover:text-nour-gold-600"
                              >
                                {t.edit}
                              </button>
                              <button
                                type="button"
                                onClick={() => setConfirm({ kind: "archive", row: r })}
                                className="rounded-lg border border-danger/60 px-2.5 py-1 text-sm text-danger hover:bg-danger/10"
                              >
                                {t.delete}
                              </button>
                            </>
                          ) : (
                            <>
                              <button
                                type="button"
                                onClick={() => restore(r)}
                                className="rounded-lg border border-nour-gold-300/60 px-2.5 py-1 text-sm text-muted hover:text-nour-gold-600"
                              >
                                {t.unarchive}
                              </button>
                              <button
                                type="button"
                                onClick={() => setConfirm({ kind: "permanent", row: r })}
                                className="rounded-lg border border-danger/60 px-2.5 py-1 text-sm text-danger hover:bg-danger/10"
                              >
                                {t.permanentDelete}
                              </button>
                            </>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </>
      )}

      <InsuranceForm t={t} open={formOpen} record={editing} onClose={() => setFormOpen(false)} />

      <ConfirmDialog
        t={t}
        open={confirm !== null}
        title={confirm?.kind === "permanent" ? t.permanentDelete : t.delete}
        message={
          confirm?.kind === "permanent"
            ? `${t.confirmPermanentDelete} (${confirm?.row.fullName ?? ""})`
            : `${t.confirmDelete} ${confirm?.row.fullName ?? ""}`
        }
        busy={busy}
        onCancel={() => setConfirm(null)}
        onConfirm={confirmAction}
      />
    </section>
  );
}
