/**
 * Insurance / registration list — standalone feature (التأمين).
 *
 * Its own collection, its own types, its own converter and data-access module.
 * Independent from the masjid/school books. Derived status (active/expired) is
 * computed for display only and never written back to Firestore.
 */
import {
  Timestamp,
  addDoc,
  collection,
  deleteDoc,
  doc,
  getDocs,
  updateDoc,
  type FirestoreDataConverter,
  type WithFieldValue,
} from "firebase/firestore";
import { useQuery } from "@tanstack/react-query";
import { getFirestoreDb } from "./firestore/client";
import { stripUndefined } from "./sanitize";
import { madridParts } from "./dates";

export type InsuranceStatus = "active" | "expired";

/** Stored document shape (Firestore doc id is added by the reader). */
export interface InsuranceDoc {
  fullName: string;
  identificationNumber: string;
  registrationDate: Timestamp;
  endDate: Timestamp;
  mobileNumber: string;
  isActive: boolean;
  createdAt: Timestamp;
  updatedAt: Timestamp;
  createdBy: string;
}

export interface Insurance extends InsuranceDoc {
  id: string;
}

export const insuranceConverter: FirestoreDataConverter<InsuranceDoc> = {
  toFirestore(data: WithFieldValue<InsuranceDoc>) {
    return data;
  },
  fromFirestore(snap) {
    const d = snap.data();
    return {
      fullName: d.fullName,
      identificationNumber: d.identificationNumber,
      registrationDate: d.registrationDate,
      endDate: d.endDate,
      mobileNumber: d.mobileNumber ?? "",
      isActive: d.isActive ?? true,
      createdAt: d.createdAt,
      updatedAt: d.updatedAt,
      createdBy: d.createdBy ?? "",
    } as InsuranceDoc;
  },
};

// --- Date helpers -----------------------------------------------------------
/** Timestamp -> "YYYY-MM-DD" for <input type="date"> (Europe/Madrid calendar day). */
export function toDateInputValue(ts: Timestamp): string {
  const { year, month, day } = madridParts(ts.toDate());
  return `${year}-${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
}

/** "YYYY-MM-DD" -> Timestamp anchored at noon to avoid day-boundary drift. */
export function fromDateInputValue(value: string): Timestamp {
  return Timestamp.fromDate(new Date(`${value}T12:00:00`));
}

// --- Derived status ---------------------------------------------------------
export function derivedStatus(i: Insurance, now: Date = new Date()): InsuranceStatus {
  return i.endDate.toDate().getTime() < now.getTime() ? "expired" : "active";
}

/** Whole days from `now` until endDate (negative when already past). */
export function daysUntilEnd(i: Insurance, now: Date = new Date()): number {
  const ms = i.endDate.toDate().getTime() - now.getTime();
  return Math.ceil(ms / 86_400_000);
}

export function isExpiringSoon(i: Insurance, now: Date = new Date(), windowDays = 30): boolean {
  const days = daysUntilEnd(i, now);
  return days >= 0 && days <= windowDays;
}

// --- Builders ---------------------------------------------------------------
export interface InsuranceInput {
  fullName: string;
  identificationNumber: string;
  registrationDate: Timestamp;
  endDate: Timestamp;
  mobileNumber?: string;
  createdBy: string;
}

export function buildInsurance(input: InsuranceInput): Omit<InsuranceDoc, "createdAt" | "updatedAt"> {
  const fullName = input.fullName.trim();
  if (!fullName) throw new Error("insurance fullName is required");
  const identificationNumber = input.identificationNumber.trim();
  if (!identificationNumber) throw new Error("insurance identificationNumber is required");
  if (!(input.registrationDate instanceof Timestamp) || !(input.endDate instanceof Timestamp)) {
    throw new Error("insurance dates are required");
  }
  if (input.endDate.toMillis() < input.registrationDate.toMillis()) {
    throw new Error("insurance endDate must be >= registrationDate");
  }
  return {
    fullName,
    identificationNumber,
    registrationDate: input.registrationDate,
    endDate: input.endDate,
    mobileNumber: input.mobileNumber?.trim() ?? "",
    isActive: true,
    createdBy: input.createdBy,
  };
}

// --- Data access ------------------------------------------------------------
export async function listInsurance(): Promise<Insurance[]> {
  const db = getFirestoreDb();
  if (!db) return [];
  const snap = await getDocs(collection(db, "insurance").withConverter(insuranceConverter));
  return snap.docs.map((d) => ({ id: d.id, ...d.data() }));
}

export async function createInsurance(input: InsuranceInput): Promise<string | null> {
  const db = getFirestoreDb();
  if (!db) return null;
  const now = Timestamp.now();
  const ref = await addDoc(
    collection(db, "insurance").withConverter(insuranceConverter),
    stripUndefined({ ...buildInsurance(input), createdAt: now, updatedAt: now })
  );
  return ref.id;
}

export async function updateInsurance(id: string, patch: Partial<InsuranceDoc>): Promise<void> {
  const db = getFirestoreDb();
  if (!db) return;
  await updateDoc(doc(db, "insurance", id), stripUndefined({ ...patch, updatedAt: Timestamp.now() }));
}

export async function archiveInsurance(id: string): Promise<void> {
  await updateInsurance(id, { isActive: false });
}

export async function unarchiveInsurance(id: string): Promise<void> {
  await updateInsurance(id, { isActive: true });
}

export async function deleteInsurancePermanent(id: string): Promise<void> {
  const db = getFirestoreDb();
  if (!db) return;
  await deleteDoc(doc(db, "insurance", id));
}

// --- Hook -------------------------------------------------------------------
export function useInsurance() {
  return useQuery({
    queryKey: ["insurance"],
    queryFn: listInsurance,
  });
}
