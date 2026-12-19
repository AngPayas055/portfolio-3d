import { CookiePreferences } from "../VisitHistory";
import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { contentFrom, loadContent } from "../content";
import Services from "./Services";
import styles from "./services.module.css";

const title = "Business Websites & Custom Web Applications | Jhon Rey Mendiola";
const description = "Compare website packages, custom web applications and monthly support for businesses in Australia, the US and beyond. Request a project quote.";
const url = "https://www.jmendiola.com/services";

export const metadata: Metadata = {
  title,
  description,
  alternates: { canonical: url },
  openGraph: { title, description, url, type: "website", siteName: "Jhon Rey Mendiola" },
  twitter: { card: "summary_large_image", title, description },
};

export default async function ServicesPage() {
  const content = await loadContent().catch(() => contentFrom({}));
  return (
    <main className={styles.page}>
      <div>
        <Link href="/portfolio" prefetch={false} className={styles.back}>
          <ArrowLeft size={17} /> Jhon Rey Mendiola · Portfolio
        </Link>
        <Services standalone content={content} />
        <CookiePreferences />
      </div>
    </main>
  );
}
