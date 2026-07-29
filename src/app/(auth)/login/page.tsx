import { redirect } from "next/navigation";

/** Legacy route — prefer /auth/sign-in */
export default function LegacyLoginPage() {
  redirect("/auth/sign-in");
}
