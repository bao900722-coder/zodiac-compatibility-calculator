import type { ReactNode } from "react";

/**
 * The pages' one copy renderer: frozen copy from content/*.json prints through this, so each
 * [label](href) becomes an <a> and each **run** a <strong> — never a visible bracket or asterisk.
 * The layout kit's Section lead, Points and Faq already render their strings through the kit's
 * own inline(); use renderCopy wherever a page prints a content string bare.
 */
const INLINE = /\[([^\]]+)\]\(([^)\s]+)\)|\*\*([^*\n]+)\*\*/g;

export function renderCopy(text: string): ReactNode {
  if (!text.includes("](") && !text.includes("**")) return text;
  const parts: ReactNode[] = [];
  let last = 0;
  for (const match of text.matchAll(INLINE)) {
    if (match.index > last) parts.push(text.slice(last, match.index));
    if (match[1] !== undefined) {
      parts.push(<a key={parts.length} href={match[2]}>{match[1]}</a>);
    } else {
      parts.push(<strong key={parts.length}>{match[3]}</strong>);
    }
    last = match.index + match[0].length;
  }
  if (last < text.length) parts.push(text.slice(last));
  return parts;
}
