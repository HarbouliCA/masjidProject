"use client";

import { useEffect, useState } from "react";
import { useAuth } from "@/lib/auth/useAuth";
import {
  createInsurance,
  updateInsurance,
  fromDateInputValue,
  toDateInputValue,
  type Insurance,
} from "@/lib/insurance";
import { Field, inputClass, buttonClass, ghostButtonClass } from "../forms/shared";
import { useSubmit } from "../forms/useSubmit";
import type { Dictionary } from "@/i18n";

export function InsuranceForm({
  t,
  open,
  record,
  onClose,
}: {
  t: Dictionary;
  open: boolean;
  record: Insurance | null;
  onClose: () => void;
}) {
  const { user } = useAuth();
  const [fullName, setFullName] = useState("");
  const [identificationNumber, setIdentificationNumber] = useState("");
  const [registrationDate, setRegistrationDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [mobileNumber, setMobileNumber] = useState("");
  const { busy, error, saved, runAndInvalidate } = useSubmit();

  useEffect(() => {
    if (open) {
      setFullName(record?.fullName ?? "");
      setIdentificationNumber(record?.identificationNumber ?? "");
      setRegistrationDate(record ? toDateInputValue(record.registrationDate) : "");
      setEndDate(record ? toDateInputValue(record.endDate) : "");
      setMobileNumber(record?.mobileNumber ?? "");
    }
  }, [open, record]);

  if (!open) return null;

  async function submit() {
    if (!fullName.trim() || !identificationNumber.trim() || !registrationDate || !endDate) return;
    if (endDate < registrationDate) return;
    await runAndInvalidate(async () => {
      const start = fromDateInputValue(registrationDate);
      const end = fromDateInputValue(endDate);
      const createdBy = user?.uid ?? "unknown";
      if (record) {
        await updateInsurance(record.id, {
          fullName: fullName.trim(),
          identificationNumber: identificationNumber.trim(),
          registrationDate: start,
          endDate: end,
          mobileNumber: mobileNumber.trim(),
        });
      } else {
        await createInsurance({
          fullName: fullName.trim(),
          identificationNumber: identificationNumber.trim(),
          registrationDate: start,
          endDate: end,
          mobileNumber: mobileNumber.trim() || undefined,
          createdBy,
        });
      }
      onClose();
    });
  }

  const dateError = Boolean(endDate && registrationDate && endDate < registrationDate);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-sm rounded-xl bg-surface p-6 shadow-xl"
        onClick={(e) => e.stopPropagation()}
        dir="rtl"
      >
        <h2 className="font-heading text-lg font-semibold">
          {record ? t.edit : t.add} · {t.insurance}
        </h2>

        <div className="mt-4 space-y-3">
          <Field label={t.fullName}>
            <input
              dir="auto"
              required
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              className={inputClass}
            />
          </Field>
          <Field label={t.identificationNumber}>
            <input
              dir="ltr"
              required
              value={identificationNumber}
              onChange={(e) => setIdentificationNumber(e.target.value)}
              className={inputClass}
            />
          </Field>
          <Field label={t.registrationDate}>
            <input
              type="date"
              required
              value={registrationDate}
              onChange={(e) => setRegistrationDate(e.target.value)}
              className={inputClass}
            />
          </Field>
          <Field label={t.endOfRegistration}>
            <input
              type="date"
              required
              value={endDate}
              onChange={(e) => setEndDate(e.target.value)}
              className={inputClass}
            />
          </Field>
          <Field label={t.mobileNumber}>
            <input
              dir="ltr"
              inputMode="tel"
              value={mobileNumber}
              onChange={(e) => setMobileNumber(e.target.value)}
              className={inputClass}
            />
          </Field>
          {dateError && <p className="text-sm text-danger">{t.insuranceEndBeforeStart}</p>}
          {error && <p className="text-sm text-danger">{error}</p>}
        </div>

        <div className="mt-6 flex flex-wrap items-center justify-end gap-2">
          {saved && <span className="text-sm text-success">{t.saved}</span>}
          <button type="button" onClick={onClose} className={ghostButtonClass}>
            {t.cancel}
          </button>
          <button
            type="button"
            onClick={submit}
            disabled={
              busy ||
              !fullName.trim() ||
              !identificationNumber.trim() ||
              !registrationDate ||
              !endDate ||
              dateError
            }
            className={buttonClass}
          >
            {busy ? t.saving : t.save}
          </button>
        </div>
      </div>
    </div>
  );
}
