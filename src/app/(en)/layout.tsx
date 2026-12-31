import type { ReactNode } from "react";
import { pageMetadata, Shell } from "@/components/shell";
import "@/app/globals.css";

export { viewport } from "@/components/shell";
export const metadata = pageMetadata("en");

export default function Layout({ children }: { children: ReactNode }) {
  return <Shell lang="en">{children}</Shell>;
}
