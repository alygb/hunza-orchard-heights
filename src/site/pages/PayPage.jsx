import { PageHeader, SiteFooter, SiteNav } from "../ui";
import { DepositBox } from "../widgets";

/* /pay — a page the team can send guests on WhatsApp.
   Optional: /pay?ref=HOH-ABC123&total=120000 fills in the reference and the booking total
   (the deposit shown is DEPOSIT.percent of that total). */
export default function PayPage() {
  const params = new URLSearchParams(typeof window === "undefined" ? "" : window.location.search);
  const reference = (params.get("ref") || "").slice(0, 20);
  const total = Number(params.get("total")) || 0;

  return (
    <div className="site">
      <SiteNav />
      <PageHeader eyebrow="Payment" title={<>Pay your <em>deposit.</em></>}>
        <p>Use these details once our team has confirmed your room on WhatsApp.</p>
      </PageHeader>
      <main className="pay-page">
        <DepositBox total={total} reference={reference} />
      </main>
      <SiteFooter />
    </div>
  );
}
