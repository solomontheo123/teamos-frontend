import type { Metadata } from "next";

import { SignInForm } from "@/features/auth/components/sign-in-form";
import { AuthShell } from "@/features/auth/components/auth-shell";

export const metadata: Metadata = {
  title: "Sign in | TeamOS",
};

export default function SignInPage() {
  return (
    <AuthShell>
      <SignInForm />
    </AuthShell>
  );
}
