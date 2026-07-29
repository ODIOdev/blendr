import { redirect } from "next/navigation";

/** Legacy route — prefer /auth/sign-up */
export default function LegacySignupPage() {
  redirect("/auth/sign-up");
}
