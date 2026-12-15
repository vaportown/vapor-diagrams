// Copyright (c) 2026 XTE Industries LLC
// SPDX-License-Identifier: MIT

/**
 * Strict XML 1.0 escaping. Strips illegal control characters and escapes
 * all XML metacharacters so output is guaranteed well-formed XML.
 */
export function escapeXml(value: string): string {
  const cleaned = value.toWellFormed().replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\uFFFE\uFFFF]/g, "");
  return cleaned
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}
