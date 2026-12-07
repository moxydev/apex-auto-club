import type { Metadata } from "next";
import Link from "next/link";
import { AuthShell } from "@/components/AuthShell";
import { ResetForm } from "@/components/forms/AuthForms";

export const metadata: Metadata = { title: "Reset password", robots: { index: false } };

export default function ResetPage() {
  return (
    <AuthShell title="Reset password" intro="We'll email you a secure link." footer={<Link href="/account/login" className="text-gold underline">Back to sign in</Link>}>
      <ResetForm />
    </AuthShell>
  );
}
