"use client";

import { Header, Footer } from "../Layout";
import { usePathname } from "next/navigation";
import { uiStringsFor } from "@/lib/ui-strings";
import type { SiteConfig } from "@/lib/site-config";

/** The site's header: the brand on the left, the nav grouped close together.
 * The kit's Header folds the links into one drawer on a phone.
 * This site launches free first, so there is no account area: no sign-in
 * control while Google sign-in is not connected (free-first rule). */
export function SiteHeader({ config, currentPath }: { config: SiteConfig; currentPath?: string }) {
  const strings = uiStringsFor(config.language || "en");
  const pathname = usePathname();
  // Static pages end in "/" while usePathname does not include it.
  const here = pathname ? (pathname.length > 1 && !pathname.endsWith("/") ? `${pathname}/` : pathname) : currentPath;
  return (
    <>
      <a className="skip-link" href="#main">{strings.skipToContent}</a>
      <Header
        brand={
          <a className="ss-brand" href="/">
            {config.brandLogo ? <img src={config.brandLogo} alt="" width={28} height={28} /> : null}
            <span className="ss-brand-name">{config.brandName}</span>
          </a>
        }
        links={config.nav.map((l) => (
          <a key={l.href} href={l.href} aria-current={here === l.href ? "page" : undefined}>
            {l.label}
          </a>
        ))}
        menuLabel={strings.menu}
      />
    </>
  );
}

/** The site's footer: one column per group of links, then the small print. */
export function SiteFooter({ config }: { config: SiteConfig }) {
  return (
    <Footer smallprint={<p>{config.footerNote}</p>}>
      {config.footerGroups?.map((g) => (
        <div className="ss-footer-group" key={g.title}>
          <h2>{g.title}</h2>
          {g.links.map((l) => (
            <a key={l.href} href={l.href}>{l.label}</a>
          ))}
        </div>
      ))}
    </Footer>
  );
}
