import type { Metadata } from "next";

import { SignInForm } from "@/features/auth/components/sign-in-form";
import { AuthShell } from "@/features/auth/components/auth-shell";

type OrganizationSignInPageProps = {
  params: Promise<{ orgSlug: string }>;
};

export async function generateMetadata({
  params,
}: OrganizationSignInPageProps): Promise<Metadata> {
  const { orgSlug } = await params;

  return {
    title: `Sign in to ${orgSlug} | TeamOS`,
  };
}

export default async function OrganizationSignInPage({
  params,
}: OrganizationSignInPageProps) {
  const { orgSlug } = await params;

  return (
    <AuthShell organizationSlug={orgSlug}>
      <SignInForm orgSlug={orgSlug} />
    </AuthShell>
  );
}
