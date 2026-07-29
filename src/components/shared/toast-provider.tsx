"use client";

import { Toaster } from "@/components/ui/sonner";

/** App-wide toast host (also mounted via Providers). */
export function ToastProvider() {
  return <Toaster richColors closeButton position="top-center" />;
}
