"use client";

import type { Route } from "next";
import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";
import { NewTabNote } from "@/components/ui/new-tab-note";
import { siteConfig } from "@/config/site.config";
import { isInterviewPage } from "@/lib/page-layout-utils";
import { routes } from "@/lib/routes";
import {
  type FooterLink,
  linkGroups,
  policyLinks,
  primaryLinks,
} from "./footer.config";

interface FooterProps {
  /** 非公式運営時の断り書き（サーバーで描いたもの。footer-disclaimer.tsx） */
  disclaimer: ReactNode;
}

export function Footer({ disclaimer }: FooterProps) {
  const pathname = usePathname();

  if (isInterviewPage(pathname)) {
    return null;
  }

  return (
    <footer className="bg-mirai-gradient text-slate-900">
      <div className="mx-auto flex w-full max-w-[500px] flex-col items-center px-6 pt-8 pb-10 md:pt-12 md:pb-14 text-center print:py-4">
        {siteConfig.features.showTeamMiraiSection && <FooterLogoSection />}
        <FooterPrimaryLinks />
        <FooterPolicies />
        {siteConfig.features.showTeamMiraiSection ? (
          <FooterCopyright />
        ) : (
          disclaimer
        )}
      </div>
    </footer>
  );
}

function FooterLogoSection() {
  return (
    <div className="flex flex-col items-center text-center mb-9">
      <Link
        href={routes.home()}
        aria-label={`${siteConfig.siteName} トップページ`}
      >
        <Image
          src="/img/logo.svg"
          alt={siteConfig.siteName}
          width={150}
          height={128}
          className="h-auto"
        />
      </Link>
    </div>
  );
}

function FooterPrimaryLinks() {
  return (
    <nav
      aria-label="主要リンク"
      className="mb-5 flex w-full flex-col gap-3 print:hidden"
    >
      <FooterLinkList links={primaryLinks} />
      {linkGroups.map(({ heading, links }) => (
        <section
          key={heading}
          className="border-t border-slate-900/25 pt-3"
          aria-label={heading}
        >
          <h2 className="text-[0.875rem] font-bold">{heading}</h2>
          <FooterLinkList links={links} />
        </section>
      ))}
    </nav>
  );
}

function FooterLinkList({ links }: { links: readonly FooterLink[] }) {
  return (
    <ul className="flex flex-wrap justify-center gap-x-5 text-[0.875rem] font-semibold text-slate-800">
      {links.map((link) => (
        <li key={link.label} translate={link.untranslated ? "no" : undefined}>
          <Link
            href={link.href as Route}
            target={link.external ? "_blank" : undefined}
            rel={link.external ? "noreferrer" : undefined}
            className="inline-block py-3 underline underline-offset-4 transition-colors hover:text-slate-900 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-slate-900"
          >
            {link.label}
            {link.external && <NewTabNote />}
          </Link>
        </li>
      ))}
    </ul>
  );
}

function FooterPolicies() {
  return (
    <div className="flex flex-col items-center text-[0.75rem] font-semibold text-slate-800 mb-5 print:hidden">
      <ul className="flex flex-wrap justify-center gap-x-4">
        {policyLinks.map((policy) => (
          <li key={policy.label}>
            <Link
              href={policy.href as Route}
              target={policy.external ? "_blank" : undefined}
              rel={policy.external ? "noreferrer" : undefined}
              className="inline-block py-3 underline underline-offset-4 transition-colors hover:text-slate-900 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-slate-900"
            >
              {policy.label}
              {policy.external && <NewTabNote />}
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}

function FooterCopyright() {
  return (
    <div className="text-center text-sm font-medium text-slate-800">
      © 2025 Team Mirai All rights Reserved
    </div>
  );
}
