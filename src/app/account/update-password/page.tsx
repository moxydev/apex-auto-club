import type { Metadata } from "next";
import { AuthShell } from "@/components/AuthShell";
import { UpdatePasswordForm } from "@/components/forms/AuthForms";

export const metadata: Metadata = { title: "Choose a new password", robots: { index: false } };

export default function UpdatePasswordPage() {
  return (
    <AuthShell title="New password">
      <UpdatePasswordForm />
    </AuthShell>
  );
}
