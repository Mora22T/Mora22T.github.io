import { Fragment, type ReactNode } from "react";

// In Arabic text, isolate Latin runs (React, PostgreSQL, C++) so the bidi algorithm can't reorder their punctuation.
// A run ends on a letter, digit or + # * so sentence punctuation (". ،") stays with the Arabic text around it.
const WORD = String.raw`[A-Za-z0-9](?:[A-Za-z0-9.+#*/\-]*[A-Za-z0-9+#*])?`;
const LATIN = new RegExp(String.raw`((?=[A-Za-z])${WORD}(?: ${WORD})*)`);

export function Bidi({ text, on }: { text: string; on: boolean }): ReactNode {
  if (!on) return text;
  return text.split(LATIN).map((part, i) => (i % 2 ? <bdi key={i}>{part}</bdi> : <Fragment key={i}>{part}</Fragment>));
}
