import type { Metadata } from "next";
import { Suspense } from "react";
import { ResetPasswordForm } from "@/components/features/auth/password-reset-forms";

export const metadata: Metadata = { title: "Reset password · 10X Vedic", robots: { index: false } };

export default function ResetPasswordPage() {
  return (
    <Suspense fallback={null}>
      <ResetPasswordForm />
    </Suspense>
  );
}
