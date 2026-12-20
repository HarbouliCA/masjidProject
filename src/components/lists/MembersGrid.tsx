"use client";

import { useMemo, useState } from "react";
import { useMembers, usePledgeMonths } from "@/lib/data/hooks";
import { MonthGrid, type MonthGridRow } from "../MonthGrid";
import { RecordPaymentDialog, type PaymentContext } from "../RecordPaymentDialog";
import { MemberForm } from "../MemberForm";
import {
  BASE_MASJID_YEARS,
  getAvailableMasjidYears,
  getDefaultMasjidYear,
  getMasjidGridMonths,
} from "@/lib/grid";
import { exportXLSX } from "@/lib/export";
import { SearchInput } from "../SearchInput";
import { matchesSearch } from "@/lib/search";
import type { Dictionary } from "@/i18n";
import type { Member } from "@/lib/schema";

export function MembersGrid({ t }: { t: Dictionary }) {
  const { data: members = [] } = useMembers();
  const { data: pledgeMonths = [] } = usePledgeMonths();
  const [context, setContext] = useState<PaymentContext | null>(null);
  const [formOpen, setFormOpen] = useState(false);
  const [editingMember, setEditingMember] = useState<Member | null>(null);
  const [showArchived, setShowArchived] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedYear, setSelectedYear] = useState<number>(() => getDefaultMasjidYear());

  const availableYears = useMemo(
    () => getAvailableMasjidYears(pledgeMonths, [...BASE_MASJID_YEARS, selectedYear]),
    [pledgeMonths, selectedYear]
  );
  const yearMonths = useMemo(() => getMasjidGridMonths(selectedYear), [selectedYear]);
  const yearPrefix = `${selectedYear}-`;

  const archivedCount = members.filter((m) => m.isActive === false).length;
  const visibleMembers = members
    .filter((m) => {
      const activeMatch = showArchived ? m.isActive === false : m.isActive !== false;
      const searchMatch =
        matchesSearch(searchQuery, m.fullName) ||
        (m.memberNumber && m.memberNumber.toString().includes(searchQuery.trim()));
      return activeMatch && searchMatch;
    })
    .sort((a, b) => (a.memberNumber ?? Infinity) - (b.memberNumber ?? Infinity));

  const rows: MonthGridRow[] = visibleMembers.map((m) => ({
    id: m.id,
    label: m.fullName + (m.isActive === false ? ` (${t.archived})` : ""),
    number: m.memberNumber != null ? String(m.memberNumber) : undefined,
    hint: memberHint(m),
    cells: pledgeMonths
      .filter((p) => p.memberId === m.id && p.month.startsWith(yearPrefix))
      .map((p) => ({
        month: p.month,
        expectedCents: p.expectedCents,
        paidCents: p.paidCents,
        obligationId: p.id,
      })),
  }));

  function memberHint(m: Member): string | undefined {
    const parts: string[] = [];
    if (m.phone) parts.push(`${t.phone}: ${m.phone}`);
    if (m.nie) parts.push(`${t.nieDni}: ${m.nie}`);
    return parts.length ? parts.join("\n") : undefined;
  }

  function exportGrid() {
    const header = [t.memberNumber, t.name, ...yearMonths.map((m) => m.label)];
    const body = visibleMembers.map((m) => [
      m.memberNumber != null ? String(m.memberNumber) : "",
      m.fullName,
      ...yearMonths.map((gm) => {
        const pm = pledgeMonths.find((p) => p.memberId === m.id && p.month === gm.key);
        return pm && pm.paidCents > 0 ? (pm.paidCents / 100).toString() : "";
      }),
    ]);
    exportXLSX(
      [header, ...body],
      `الشرط ${selectedYear}`,
      `الشرط-${selectedYear}.xlsx`
    );
  }

  return (
    <>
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
          <SearchInput
            t={t}
            value={searchQuery}
            onChange={setSearchQuery}
          />
        </div>
        <div className="flex items-center gap-2">
          <select
            dir="ltr"
            value={selectedYear}
            onChange={(e) => setSelectedYear(Number(e.target.value))}
            aria-label={t.year}
            className="rounded-lg border border-nour-gold-300/60 bg-surface px-3 py-2 text-sm text-foreground tabular-nums focus:border-nour-gold-500 focus:outline-none"
          >
            {availableYears.map((year) => (
              <option key={year} value={year}>
                {year}
              </option>
            ))}
          </select>
          <button
            type="button"
            onClick={exportGrid}
            className="rounded-lg border border-nour-gold-300/60 px-4 py-2 text-sm text-muted hover:text-nour-gold-600"
          >
            {t.export}
          </button>
          {!showArchived && (
            <button
              type="button"
              onClick={() => {
                setEditingMember(null);
                setFormOpen(true);
              }}
              className="rounded-lg bg-primary px-4 py-2 text-sm text-primary-foreground"
            >
              {t.add}
            </button>
          )}
        </div>
      </div>
      {visibleMembers.length === 0 ? (
        <div className="rounded-xl border border-nour-gold-300/40 bg-surface py-12 text-center">
          <p className="text-sm text-muted">{t.emptyState}</p>
        </div>
      ) : (
        <MonthGrid
          months={yearMonths}
          rows={rows}
          labelHeader={t.members}
          numberHeader={t.memberNumber}
          onLabelClick={(rowId) => {
            const member = members.find((m) => m.id === rowId) ?? null;
            setEditingMember(member);
            setFormOpen(true);
          }}
          onCellClick={(rowId, cell, monthKey) => {
            const member = members.find((m) => m.id === rowId);
            const monthName = yearMonths.find((m) => m.key === monthKey)?.label ?? monthKey;
            setContext({
              rowLabel: member?.fullName ?? rowId,
              monthLabel: `${monthName} ${selectedYear}`,
              monthKey: monthKey,
              expectedCents: cell ? cell.expectedCents : (member?.monthlyPledgeCents ?? 1000),
              currentPaidCents: cell?.paidCents ?? 0,
              obligationId: cell?.obligationId ?? "",
              againstType: "pledgeMonth",
              scope: "masjid",
              memberId: rowId,
            });
          }}
        />
      )}
      <RecordPaymentDialog
        t={t}
        context={context}
        onClose={() => setContext(null)}
      />
      <MemberForm
        t={t}
        open={formOpen}
        member={editingMember}
        defaultStartMonth={`${selectedYear}-01`}
        onClose={() => setFormOpen(false)}
      />
    </>
  );
}
