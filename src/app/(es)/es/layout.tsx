import type { ReactNode } from "react";
import { pageMetadata, Shell } from "@/components/shell";
import "@/app/globals.css";

export { viewport } from "@/components/shell";
export const metadata = pageMetadata("es");

export default function Layout({ children }: { children: ReactNode }) {
  return <Shell lang="es">{children}</Shell>;
}
