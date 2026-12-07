import type { Metadata } from "next";
import Link from "next/link";
import { AuthShell } from "@/components/AuthShell";
import { LoginForm } from "@/components/forms/AuthForms";

export const metadata: Metadata = { title: "Sign in", robots: { index: false } };

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ next?: string; error?: string }> }) {
  const sp = await searchParams;
  return (
    <AuthShell title="Sign in" intro="Welcome back to the club." footer={<>New here? <Link href="/account/register" className="text-gold underline">Create an account</Link></>}>
      {sp.error === "link" && <p className="mb-4 text-sm text-red-300">That link has expired or is invalid. Please try again.</p>}
      <LoginForm next={sp.next} />
    </AuthShell>
  );
}
