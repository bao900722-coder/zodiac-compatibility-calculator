import type { ComponentType } from "react";

import type { Route, SiteConfig } from "../../lib/site-config";

import type { PageContent } from "../../lib/content";

import HomePage from "./HomePage";
import ContactPage from "./ContactPage";
import CookiesPage from "./CookiesPage";
import PrivacyPage from "./PrivacyPage";
import RefundPage from "./RefundPage";
import TermsPage from "./TermsPage";
import EditorialPage from "./EditorialPage";
import ZodiacDirectoryPage from "./ZodiacDirectoryPage";
import PairGuidePage from "./PairGuidePage";
import ResultPage from "./ResultPage";

// AUTO-COMPOSED by the per-route native authoring pass — entries are
// merged per route from each accepted patch; hand edits are overwritten.
// An unregistered route renders the deterministic composition.

export type NativeRouteProps = {
  route: Route;
  content: PageContent;
  config: SiteConfig;
};

export const nativeRoutes: Record<string, ComponentType<NativeRouteProps>> = {
  "/": HomePage,
  "/contact/": ContactPage,
  "/cookies/": CookiesPage,
  "/pricing/": EditorialPage,
  "/privacy/": PrivacyPage,
  "/refund/": RefundPage,
  "/terms/": TermsPage,
  "/methodology/": EditorialPage,
  "/report/": EditorialPage,
  "/report/sample/": EditorialPage,
  "/result/": ResultPage,
  "/zodiac/": ZodiacDirectoryPage,
  "/zodiac/aries-and-leo/": PairGuidePage,
  "/zodiac/taurus-and-virgo/": PairGuidePage,
  "/zodiac/aries-and-libra/": PairGuidePage,
  "/zodiac/gemini-and-scorpio/": PairGuidePage,
};

