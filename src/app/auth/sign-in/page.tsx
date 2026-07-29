import { SignInForm } from "@/features/auth/email-auth-forms";

export default async function SignInPage({
  searchParams,
}: {
  searchParams: Promise<{ message?: string; error?: string }>;
}) {
  const params = await searchParams;
  return <SignInForm message={params.message ?? params.error} />;
}
