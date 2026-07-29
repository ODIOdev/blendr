import { SignUpForm } from "@/features/auth/email-auth-forms";
import { isSupabaseConfigured } from "@/lib/env";

export default function SignUpPage() {
  return <SignUpForm supabaseConfigured={isSupabaseConfigured()} />;
}
