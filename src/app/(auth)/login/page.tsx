import type { Metadata } from "next";
import { LoginView } from "@/features/auth/LoginView";
import { ScreenView } from "@/components/analytics/Analytics";

export const metadata: Metadata = { title: "로그인" };

export default function LoginPage() {
  return (
    <>
      <ScreenView type="login" />
      <LoginView />
    </>
  );
}
