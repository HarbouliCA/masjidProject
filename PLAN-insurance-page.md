# PLAN — صفحة التأمين (Insurance page)

> Confirmed with the client. The handwritten sheet lists **people registered for
> insurance coverage** (a registration list), not insurance *policies* — the
> columns below replace the earlier draft. `amount`, `type`, `company`,
> `policyNumber`, `status` and `notes` are **not** part of the model.

## 1. Decisions (confirmed)

| Question | Decision |
|---|---|
| Columns | fullName, identificationNumber, registrationDate, endDate, mobileNumber (below) |
| Access | **admin only** (read + write) |
| Nav icon | text-only, matches current nav |
| Money storage | n/a — no monetary field (earlier "amount" column removed) |
| Delete | soft-delete (`isActive=false`) + permanent delete, like members/families |

## 2. Route & navigation

- New route: `src/app/[locale]/insurance/page.tsx` (server component), same pattern
  as `events/page.tsx` / `settings/page.tsx`.
- `src/app/[locale]/layout.tsx`: add one nav entry between School and Settings:
  `{ href: `/${locale}/insurance`, label: t.insurance }`.
- Auth: `RequireAuth` (already wraps everything in `[locale]/layout.tsx`) + page-level
  `<RequireRole roles={["admin"]}>`.

## 3. Data model — new collection `insurance`

Self-contained module `src/lib/insurance.ts` (types + Firestore converter + CRUD +
`useInsurance` hook). No reuse of school/masjid docs.

```ts
export interface Insurance {
  id: string;                    // Firestore doc id
  fullName: string;              // الاسم الكامل
  identificationNumber: string;  // رقم الهوية (NIE/DNI — NOT unique; same person may re-register)
  registrationDate: Timestamp;   // تاريخ التسجيل
  endDate: Timestamp;            // تاريخ نهاية التسجيل
  mobileNumber: string;          // رقم الجوال (optional)
  isActive: boolean;             // soft-delete
  createdAt: Timestamp;
  updatedAt: Timestamp;
  createdBy: string;             // uid
}
```

- Derived status (display only, never stored): `active` (endDate ≥ today) /
  `expired` (endDate < today). Expiring-soon = active and endDate within 30 days.

## 4. Firestore rules diff (NOT deployed without approval)

```rules
function validInsuranceDoc(d) {
  return d.fullName is string && d.fullName.size() > 0
    && d.identificationNumber is string && d.identificationNumber.size() > 0
    && d.registrationDate is timestamp
    && d.endDate is timestamp
    && d.endDate >= d.registrationDate
    && d.mobileNumber is string
    && d.createdAt is timestamp
    && d.updatedAt is timestamp
    && d.createdBy is string;
}

match /insurance/{id} {
  allow read:            if isAdmin();
  allow create, update:  if isAdmin() && validInsuranceDoc(request.resource.data);
  allow delete:          if isAdmin();
}
```

No composite index required.

## 5. UI

- `src/components/insurance/InsuranceManager.tsx` (client): toolbar (search by name /
  ID / mobile, status filter active/expired/all, show-archived toggle, add button),
  table, count summary.
- `src/components/insurance/InsuranceForm.tsx` (client): add/edit dialog, reusing
  `Field`, `inputClass`, `buttonClass`, `useSubmit`, `ConfirmDialog`.
- Table columns (RTL order): الاسم الكامل · رقم الهوية · تاريخ التسجيل · تاريخ نهاية
  التسجيل · رقم الجوال · إجراءات (تعديل / حذف).
- Expiring-soon badge (`ينتهي قريباً`, amber) on endDate when active and ≤30 days left.
- Default sort: endDate ascending (soonest expiry first).
- States: loading, empty, error + retry (`useQuery` `isError`/`refetch`), inline
  saved/error via `useSubmit`.

## 6. Validation

- Required: fullName, identificationNumber, registrationDate, endDate (mobile optional).
- `endDate >= registrationDate` (Arabic error). Trim all string inputs.

## 7. Test plan

Unit (`src/lib/insurance.test.ts`): builder rejects missing/invalid fields; endDate ≥
registrationDate; derived status + expiring-soon boundaries (0/29/30/31 days).

Rules (`tests/rules/firestore.rules.test.ts`): unauth blocked; non-admin (teacher)
blocked; admin create valid succeeds; invalid (missing field / endDate<start) rejected;
update/delete admin-only.

Manual/e2e checklist: nav position + active state + auth/role guard; CRUD persists
(Timestamp/number types); archive/unarchive/permanent-delete; search Arabic+Latin +
filter combined + empty state; loading/empty/error+retry; no double-submit; RTL +
mobile; `lint`/`typecheck`/`build` clean.

## 8. Risks

- Timestamp ↔ date-string conversion must round-trip via `formatDate`/`madridParts`
  (Europe/Madrid) — use `T12:00:00` noon anchoring like `EventsList`.
- `createdBy` requires the signed-in uid (from `useAuth`); fallback `"unknown"` when
  Firebase is unconfigured.
- No server-side uniqueness for identificationNumber (correct: re-registration allowed).
