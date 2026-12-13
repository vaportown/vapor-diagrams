// Copyright (c) 2026 XTE Industries LLC
// SPDX-License-Identifier: MIT

import type { DiagramSpec } from "./types.ts";

/**
 * Built-in canonical Vapor ecosystem architecture diagrams (https://vapor.town).
 */

export const VAPOR_DIAGRAM_SPEC: DiagramSpec = {
  id: "vapor",
  eyebrow: "VAPOR ARCHITECTURE  ·  vapor.town",
  headerBadge: "Sessions and harnesses",
  ariaLabel:
    "Vapor ranks harnesses with vapord and can switch harnesses in the same pane at a Claude Code or Codex limit.",
  width: 960,
  height: 460,
  columns: [
    {
      id: "col-client",
      flex: 0.98,
      cards: [
        {
          id: "pty-client",
          eyebrow: "01 · Sessions",
          title: "Terminal · menu bar",
          subtitle: "vapor claude or the Mac app",
          icon: "terminal",
          subcards: [
            {
              tone: "accent",
              icon: "zap",
              badge: "PTY",
              title: "Run in your terminal",
              lines: [
                "Run an enrolled harness",
                "Rex is optional for CLI runs",
              ],
            },
            {
              tone: "ok",
              icon: "sync",
              badge: "Switch",
              title: "At a limit",
              lines: [
                "Claude Code or Codex",
                "Can switch harnesses",
              ],
            },
          ],
        },
      ],
    },
    {
      id: "col-daemon",
      flex: 1.15,
      cards: [
        {
          id: "vapord",
          eyebrow: "02 · Routing",
          title: "vapord",
          subtitle: "Ranks harnesses and tracks usage",
          icon: "server",
          accent: true,
          subcards: [
            {
              tone: "accent",
              icon: "layers",
              badge: "Rank",
              title: "Harness selection",
              lines: [
                "Ranks by quota, time, and load",
                "Skips held harnesses",
              ],
            },
            {
              tone: "ok",
              icon: "graph",
              badge: "Reset",
              title: "Banked Codex resets",
              lines: [
                "Can redeem a credit at a limit",
                "Can keep the same session",
              ],
            },
            {
              tone: "warn",
              icon: "code",
              badge: "API",
              title: "Local API",
              lines: [
                "Streams events over WebSocket",
                "Issues a token for each lease",
              ],
            },
          ],
        },
      ],
    },
    {
      id: "col-backends",
      flex: 1.05,
      cards: [
        {
          id: "accounts",
          eyebrow: "03 · Pool",
          title: "Enrolled harnesses",
          subtitle: "Commands for each client",
          icon: "key",
          rows: [
            { icon: "verified", tone: "ok", label: "Claude Code", meta: "vapor claude" },
            { icon: "verified", tone: "ok", label: "Codex", meta: "vapor codex" },
            { icon: "verified", tone: "ok", label: "Antigravity", meta: "vapor agy" },
          ],
        },
        {
          id: "plugins",
          eyebrow: "04 · Plugins",
          title: "Plugin actions",
          subtitle: "Examples of JSON actions",
          icon: "extensions",
          rows: [
            { icon: "sync", tone: "accent", label: "Claude reset", meta: "claim_reset" },
            { icon: "graph", tone: "warn", label: "Name a session", meta: "name_task" },
            { icon: "globe", tone: "ok", label: "Route a prompt", meta: "route_dispatch" },
          ],
        },
      ],
    },
  ],
  arrows: [
    {
      from: "pty-client",
      to: "vapord",
      label: "Lease",
      sublabel: "HTTP",
      tone: "accent",
      bidirectional: true,
    },
    {
      from: "vapord",
      to: "accounts",
      label: "Select",
      tone: "ok",
    },
    {
      from: "vapord",
      to: "plugins",
      label: "Actions",
      sublabel: "JSON",
      tone: "warn",
      bidirectional: true,
    },
  ],
  footer: {
    eyebrow: "Inspect sessions",
    items: [
      { icon: "lock", tone: "ok", label: "Harnesses", detail: "vapor harness ls" },
      { icon: "shield", tone: "accent", label: "Session list", detail: "vapor sessions" },
      { icon: "terminal", tone: "warn", label: "Workspace", detail: "vapor tui" },
      { icon: "verified", tone: "ok", label: "Setup checks", detail: "vapor doctor" },
    ],
  },
};

export const VAPOR_BROWSER_DIAGRAM_SPEC: DiagramSpec = {
  id: "vapor-browser",
  eyebrow: "VAPOR-BROWSER ARCHITECTURE  ·  vapor.town",
  headerBadge: "WebKit and MCP",
  ariaLabel:
    "Vapor Browser connects MCP clients to WebKit tabs. Tabs in a named profile share a data store.",
  width: 960,
  height: 450,
  columns: [
    {
      id: "col-agents",
      flex: 1.05,
      cards: [
        {
          id: "coding-agents",
          eyebrow: "01 · Clients",
          title: "MCP clients",
          subtitle: "Local process or HTTP client",
          icon: "terminal",
          subcards: [
            {
              tone: "ok",
              icon: "plug",
              badge: "Local",
              title: "Standard I/O bridge",
              lines: [
                "vapor-browser mcp",
                "Bridges to the browser service",
              ],
            },
            {
              tone: "accent",
              icon: "globe",
              badge: "HTTP",
              title: "HTTP POST /mcp",
              lines: [
                "JSON-RPC requests",
                "Use a tunnel for remote access",
              ],
            },
          ],
        },
      ],
    },
    {
      id: "col-server",
      flex: 1.15,
      cards: [
        {
          id: "vb-serve",
          eyebrow: "02 · macOS service",
          title: "vapor-browser serve",
          subtitle: "Default listener at 127.0.0.1:7846",
          icon: "server",
          accent: true,
          subcards: [
            {
              tone: "accent",
              icon: "layers",
              badge: "Tabs",
              title: "Tab tracking",
              lines: [
                "One profile can host several tabs",
                "Each tab has its own ID",
              ],
            },
            {
              tone: "ok",
              icon: "eye",
              badge: "Page",
              title: "Snapshot references",
              lines: [
                "Choose a control such as @e1",
                "Supply its snapshot epoch",
              ],
            },
            {
              tone: "warn",
              icon: "key",
              badge: "Sign-in",
              title: "Visible handoff",
              lines: [
                "show --wait opens the window",
                "Choose Return to agent to finish",
              ],
            },
          ],
        },
      ],
    },
    {
      id: "col-stores",
      flex: 0.95,
      cards: [
        {
          id: "wk-stores",
          eyebrow: "03 · WebKit storage",
          title: "WKWebsiteDataStore",
          subtitle: "One store per named profile",
          icon: "lock",
          subcards: [
            {
              tone: "ok",
              icon: "verified",
              badge: "Named",
              title: "work",
              lines: [
                "Persistent site data",
                "Tabs share sign-ins",
              ],
            },
            {
              tone: "warn",
              icon: "beaker",
              badge: "Named",
              title: "staging",
              lines: [
                "Separate from work",
              ],
            },
            {
              tone: "accent",
              icon: "shield",
              badge: "Private",
              title: "Ephemeral tab",
              lines: [
                "Nonpersistent store",
              ],
            },
          ],
        },
      ],
    },
  ],
  arrows: [
    {
      from: "coding-agents",
      to: "vb-serve",
      label: "MCP",
      sublabel: "POST",
      tone: "accent",
      bidirectional: true,
    },
    {
      from: "vb-serve",
      to: "wk-stores",
      label: "WebKit",
      sublabel: "Store",
      tone: "ok",
      bidirectional: true,
    },
  ],
  footer: {
    eyebrow: "How a profile works",
    items: [
      { icon: "cpu", tone: "ok", label: "Web engine", detail: "WKWebView on macOS" },
      { icon: "lock", tone: "accent", label: "Profile ID", detail: "UUIDv5 per profile name" },
      { icon: "globe", tone: "warn", label: "Storage", detail: "Separate named stores" },
      { icon: "eye", tone: "ok", label: "Snapshot", detail: "Stale epochs fail" },
    ],
  },
};

export const CLAUDE_RESET_DIAGRAM_SPEC: DiagramSpec = {
  id: "claude-reset",
  eyebrow: "CLAUDE RESET  ·  vapor.town",
  headerBadge: "Built-in browser flow",
  ariaLabel:
    "Vapor uses Vapor Browser unless a runnable plugin handles the Claude reset. The built-in flow requires a matching email and one eligible offer, records a key before clicking, and checks usage after submission.",
  width: 960,
  height: 455,
  columns: [
    {
      id: "col-step1",
      flex: 0.95,
      cards: [
        {
          id: "step-detect",
          eyebrow: "01 · Request",
          title: "Claude reset",
          subtitle: "From the CLI or Mac app",
          icon: "graph",
          subcards: [
            {
              tone: "warn",
              icon: "zap",
              badge: "CLI",
              title: "From a terminal",
              lines: [
                "vapor harness claim-reset",
                "Pass the harness ID",
              ],
            },
            {
              tone: "accent",
              icon: "layers",
              badge: "Mac",
              title: "Both can redeem",
              lines: [
                "Claim reset",
                "Check for reset",
              ],
            },
            {
              tone: "ok",
              icon: "extensions",
              badge: "Route",
              title: "Plugin override",
              lines: [
                "A runnable reset plugin",
                "takes precedence",
              ],
            },
          ],
        },
      ],
    },
    {
      id: "col-step2",
      flex: 1.2,
      cards: [
        {
          id: "step-browser",
          eyebrow: "02 · Built-in path",
          title: "Vapor Browser",
          subtitle: "vapord checks the Claude account",
          icon: "sync",
          accent: true,
          subcards: [
            {
              tone: "ok",
              icon: "lock",
              badge: "Site",
              title: "Claude usage page",
              lines: [
                "Use the harness ID as the profile",
                "Open claude.ai/settings/usage",
              ],
            },
            {
              tone: "accent",
              icon: "shield",
              badge: "Offer",
              title: "Check before clicking",
              lines: [
                "Require a matching email",
                "One eligible Reset for free button",
              ],
            },
            {
              tone: "warn",
              icon: "verified",
              badge: "Key",
              title: "Record before clicking",
              lines: [
                "Save the window key under lock",
                "Skip a key already recorded",
              ],
            },
          ],
        },
      ],
    },
    {
      id: "col-step3",
      flex: 0.95,
      cards: [
        {
          id: "step-reprobe",
          eyebrow: "03 · Result",
          title: "Check quota again",
          subtitle: "Quota can stay unchanged",
          icon: "check",
          subcards: [
            {
              tone: "ok",
              icon: "code",
              badge: "Status",
              title: "First click",
              lines: [
                "A dialog may need a click",
                "Vapor reports submitted",
              ],
            },
            {
              tone: "ok",
              icon: "terminal",
              badge: "Usage",
              title: "Follow-up probe",
              lines: [
                "vapord requests fresh usage",
                "The probe can fail",
              ],
            },
            {
              tone: "warn",
              icon: "sync",
              badge: "Retry",
              title: "Check the result",
              lines: [
                "Confirm your quota",
                "The key can block a retry",
              ],
            },
          ],
        },
      ],
    },
  ],
  arrows: [
    {
      from: "step-detect",
      to: "step-browser",
      label: "Built-in",
      sublabel: "path",
      tone: "accent",
    },
    {
      from: "step-browser",
      to: "step-reprobe",
      label: "Click",
      sublabel: "result",
      tone: "ok",
    },
  ],
  footer: {
    eyebrow: "When the built-in path skips a click",
    items: [
      { icon: "shield", tone: "ok", label: "Profile", detail: "Sign-in needed" },
      { icon: "lock", tone: "accent", label: "Email", detail: "Missing or different" },
      { icon: "sync", tone: "warn", label: "Offer", detail: "Missing or ambiguous" },
      { icon: "verified", tone: "ok", label: "Journal", detail: "Key already recorded" },
    ],
  },
};

export const VAPORTOWN_AUTH_DIAGRAM_SPEC: DiagramSpec = {
  id: "vaportown-auth",
  eyebrow: "VAPOR.TOWN AUTH & VERIFICATION  ·  vapor.town",
  headerBadge: "Web sign-in",
  ariaLabel:
    "Vapor checks a passkey or an emailed link, stores the session in Cloudflare D1, and sends the browser a session cookie.",
  width: 960,
  height: 455,
  columns: [
    {
      id: "col-client",
      flex: 0.95,
      cards: [
        {
          id: "auth-client",
          eyebrow: "01 · Browser",
          title: "Choose a sign-in",
          subtitle: "Passkey or emailed link",
          icon: "globe",
          subcards: [
            {
              tone: "ok",
              icon: "key",
              badge: "FIDO2",
              title: "Passkey",
              lines: [
                "Sign a one-use challenge",
                "Check origin and RP ID",
              ],
            },
            {
              tone: "accent",
              icon: "sparkle",
              badge: "Email",
              title: "Magic link",
              lines: [
                "Token hash stored in D1",
                "Use once by expiry",
              ],
            },
          ],
        },
      ],
    },
    {
      id: "col-worker",
      flex: 1.2,
      cards: [
        {
          id: "auth-worker",
          eyebrow: "02 · Cloudflare",
          title: "Web Worker",
          subtitle: "Checks sign-in and creates a session",
          icon: "cpu",
          accent: true,
          subcards: [
            {
              tone: "accent",
              icon: "shield",
              badge: "Check",
              title: "Prevent a second use",
              lines: [
                "Consume an unexpired link",
                "Or verify a passkey signature",
              ],
            },
            {
              tone: "ok",
              icon: "lock",
              badge: "Web",
              title: "Session cookie",
              lines: [
                "HttpOnly and SameSite=Lax",
                "Add Secure on HTTPS",
              ],
            },
          ],
        },
      ],
    },
    {
      id: "col-infra",
      flex: 0.95,
      cards: [
        {
          id: "auth-d1",
          eyebrow: "03 · Storage",
          title: "Cloudflare D1",
          subtitle: "Authentication tables",
          icon: "server",
          rows: [
            { icon: "key", tone: "ok", label: "passkeys", meta: "counter" },
            { icon: "lock", tone: "accent", label: "magic_links", meta: "token_hash" },
            { icon: "verified", tone: "ok", label: "sessions", meta: "expires_at_ms" },
          ],
        },
        {
          id: "auth-email",
          eyebrow: "04 · Email",
          title: "Email service",
          subtitle: "Cloudflare sends the link",
          icon: "rocket",
          rows: [
            { icon: "shield", tone: "warn", label: "Sign-in URL", meta: "/auth/verify" },
          ],
        },
      ],
    },
  ],
  arrows: [
    {
      from: "auth-client",
      to: "auth-worker",
      label: "HTTPS",
      sublabel: "Cookie",
      tone: "accent",
      bidirectional: true,
    },
    {
      from: "auth-worker",
      to: "auth-d1",
      label: "SQL",
      sublabel: "D1",
      tone: "ok",
      bidirectional: true,
    },
    {
      from: "auth-worker",
      to: "auth-email",
      label: "Send",
      tone: "warn",
    },
  ],
  footer: {
    eyebrow: "Checks on the sign-in model",
    items: [
      { icon: "book", tone: "accent", label: "TLA+ model", detail: "Link use and revocation" },
      { icon: "verified", tone: "ok", label: "Lean proofs", detail: "Single-use links in the model" },
      { icon: "beaker", tone: "warn", label: "Property tests", detail: "Generated commands" },
      { icon: "cpu", tone: "ok", label: "Simulation", detail: "Seeded events" },
    ],
  },
};

export const VAPOR_MAC_DIAGRAM_SPEC: DiagramSpec = {
  id: "vapor-mac",
  eyebrow: "VAPOR-MAC & REX DISPATCH  ·  vapor.town",
  headerBadge: "Menu bar and Rex",
  ariaLabel:
    "Open the Vapor menu to send a prompt to Rex. You can also run a session in your own terminal.",
  width: 980,
  height: 465,
  columns: [
    {
      id: "col-app",
      flex: 1.12,
      cards: [
        {
          id: "vapor-app",
          eyebrow: "01 · Mac app",
          title: "Vapor.app",
          subtitle: "Menu bar and session window",
          icon: "layers",
          accent: true,
          subcards: [
            {
              tone: "accent",
              icon: "zap",
              badge: "Menu",
              title: "Open the composer",
              lines: [
                "Default shortcut is ⌘⇧V",
                "Press ⌘↩ to send a prompt",
              ],
            },
            {
              tone: "ok",
              icon: "layers",
              badge: "Window",
              title: "Browse sessions",
              lines: [
                "Press ⌘O from the menu",
                "See sessions in one window",
              ],
            },
            {
              tone: "warn",
              icon: "rocket",
              badge: "App",
              title: "App updates",
              lines: [
                "Sparkle checks for releases",
                "Updates can relaunch the app",
              ],
            },
          ],
        },
      ],
    },
    {
      id: "col-daemon",
      flex: 1.06,
      cards: [
        {
          id: "vapord",
          eyebrow: "02 · Service",
          title: "vapord",
          subtitle: "Local listener or Unix socket",
          icon: "server",
          subcards: [
            {
              tone: "accent",
              icon: "cpu",
              badge: "Rex",
              title: "Place a session",
              lines: [
                "Use space in a matching tab",
                "Then try an exited pane",
              ],
            },
            {
              tone: "ok",
              icon: "graph",
              badge: "Pool",
              title: "Harness selection",
              lines: [
                "Check quota and readiness",
                "Skip a held harness",
              ],
            },
            {
              tone: "warn",
              icon: "zap",
              badge: "API",
              title: "Local events",
              lines: [
                "WebSocket at /v1/events",
                "HTTP for lease requests",
              ],
            },
          ],
        },
      ],
    },
    {
      id: "col-targets",
      flex: 1.12,
      cards: [
        {
          id: "rex-workspace",
          eyebrow: "03 · Dispatch",
          title: "Rex pane",
          subtitle: "Group sessions by project",
          icon: "terminal",
          rows: [
            { icon: "terminal", tone: "accent", label: "New pane", meta: "If space permits" },
            { icon: "eye", tone: "ok", label: "Default tab limit", meta: "Four panes" },
          ],
        },
        {
          id: "standalone-router",
          eyebrow: "04 · Terminal",
          title: "Run from a shell",
          subtitle: "Start a session without Rex",
          icon: "plug",
          rows: [
            { icon: "key", tone: "ok", label: "Claude Code", meta: "vapor claude" },
            { icon: "extensions", tone: "warn", label: "Codex", meta: "vapor codex" },
          ],
        },
      ],
    },
  ],
  arrows: [
    {
      from: "vapor-app",
      to: "vapord",
      label: "API",
      sublabel: "Events",
      tone: "accent",
      bidirectional: true,
    },
    {
      from: "vapord",
      to: "rex-workspace",
      label: "Dispatch",
      sublabel: "Rex",
      tone: "ok",
      bidirectional: true,
    },
    {
      from: "vapord",
      to: "standalone-router",
      label: "Lease",
      sublabel: "HTTP",
      tone: "warn",
      bidirectional: true,
    },
  ],
  footer: {
    eyebrow: "Session controls",
    items: [
      { icon: "zap", tone: "accent", label: "Open menu", detail: "⌘⇧V by default" },
      { icon: "terminal", tone: "ok", label: "Open window", detail: "⌘O from the menu" },
      { icon: "rocket", tone: "warn", label: "Dispatch", detail: "⌘↩ from the composer" },
      { icon: "lock", tone: "ok", label: "Default TCP address", detail: "127.0.0.1:7845" },
    ],
  },
};

export const DIAGRAM_CATALOG = {
  vapor: VAPOR_DIAGRAM_SPEC,
  "vapor-browser": VAPOR_BROWSER_DIAGRAM_SPEC,
  "vapor-mac": VAPOR_MAC_DIAGRAM_SPEC,
  "claude-reset": CLAUDE_RESET_DIAGRAM_SPEC,
  "vaportown-auth": VAPORTOWN_AUTH_DIAGRAM_SPEC,
} as const satisfies Record<string, DiagramSpec>;

export type CatalogDiagramId = keyof typeof DIAGRAM_CATALOG;

export const CATALOG_IDS: readonly CatalogDiagramId[] = Object.keys(
  DIAGRAM_CATALOG,
) as CatalogDiagramId[];
