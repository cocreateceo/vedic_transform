import type { Metadata } from "next";
import { ForgotPasswordForm } from "@/components/features/auth/password-reset-forms";

export const metadata: Metadata = { title: "Forgot password · 10X Vedic", robots: { index: false } };

export default function ForgotPasswordPage() {
  return <ForgotPasswordForm />;
}
