"use client";

import type { Route } from "next";
import Image from "next/image";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";
import { FoldMark } from "@/components/fold-mark-view";
import Link from "@/components/link";
import { NewTabNote } from "@/components/ui/new-tab-note";
import { siteConfig } from "@/config/site.config";
import { isInterviewPage } from "@/lib/page-layout-utils";
import { routes, SITE_LINKS_ANCHOR } from "@/lib/routes";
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
    <footer className="bg-mirai-header mirai-on-dark print:bg-transparent print:text-black">
      <div className="mx-auto flex w-full max-w-[500px] flex-col items-center px-6 pt-5 pb-8 md:pt-10 md:pb-12 text-center print:py-4">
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
      id={SITE_LINKS_ANCHOR}
      aria-label="主要リンク"
      className="mb-3 flex w-full flex-col gap-3 print:hidden"
    >
      <FooterLinkList links={primaryLinks} />
      {/* 行き先が多いので、組ごとに畳んでおく（同じ組が、メニューとトップにもある） */}
      <div className="flex flex-col divide-y divide-mirai-border border-y border-mirai-border">
        {linkGroups.map(({ heading, links }) => (
          <details key={heading}>
            <summary className="flex min-h-12 cursor-pointer list-none items-center justify-between gap-3 big-text:flex-wrap big-text:py-2 text-left text-[0.875rem] [&::-webkit-details-marker]:hidden">
              <h2 className="font-bold">{heading}</h2>
              <FoldMark />
            </summary>
            <div className="pb-2">
              <FooterLinkList links={links} />
            </div>
          </details>
        ))}
      </div>
    </nav>
  );
}

function FooterLinkList({ links }: { links: readonly FooterLink[] }) {
  return (
    <ul className="flex flex-wrap justify-center gap-x-5 text-[0.875rem] font-semibold">
      {links.map((link) => (
        <li key={link.label} translate={link.untranslated ? "no" : undefined}>
          <Link
            href={link.href as Route}
            target={link.external ? "_blank" : undefined}
            rel={link.external ? "noreferrer" : undefined}
            className="inline-block py-3 underline underline-offset-4 hover:no-underline focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-mirai-focus"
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
    <div className="flex flex-col items-center text-[0.75rem] font-semibold mb-3 print:hidden">
      <ul className="flex flex-wrap justify-center gap-x-4">
        {policyLinks.map((policy) => (
          <li key={policy.label}>
            <Link
              href={policy.href as Route}
              target={policy.external ? "_blank" : undefined}
              rel={policy.external ? "noreferrer" : undefined}
              className="inline-block py-3 underline underline-offset-4 hover:no-underline focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-mirai-focus"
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
    <div className="text-center text-sm font-medium">
      © 2025 Team Mirai All rights Reserved
    </div>
  );
}
