import type { Metadata } from "next";
import Link from "next/link";
import { AuthShell } from "@/components/AuthShell";
import { RegisterForm } from "@/components/forms/AuthForms";

export const metadata: Metadata = { title: "Create account", robots: { index: false } };

export default function RegisterPage() {
  return (
    <AuthShell title="Join the club" intro="Create your account to enter competitions and track your entries." footer={<>Already a member? <Link href="/account/login" className="text-gold underline">Sign in</Link></>}>
      <RegisterForm />
    </AuthShell>
  );
}
