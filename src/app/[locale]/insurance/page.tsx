import { getDictionary, type Locale } from "@/i18n";
import { RequireRole } from "@/components/auth/RequireRole";
import { InsuranceManager } from "@/components/insurance/InsuranceManager";

export default async function InsurancePage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  const t = getDictionary(locale as Locale);

  return (
    <section className="space-y-4">
      <h1 className="font-heading text-xl font-semibold">{t.insurance}</h1>
      <RequireRole roles={["admin"]}>
        <InsuranceManager t={t} />
      </RequireRole>
    </section>
  );
}
