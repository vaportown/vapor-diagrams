// Copyright (c) 2026 XTE Industries LLC
// SPDX-License-Identifier: MIT

import { readFileSync } from "node:fs";
import { pathToFileURL } from "node:url";

const families = ["sonnet", "terra", "hydrogen"];
const purposes = new Set(["turn-digest", "session-title"]);
const outcomes = new Set(["completed", "failed", "interrupted"]);
const bounded = value => Number.isSafeInteger(value) && value >= 0;
const opaque = value => typeof value === "string" && /^e_[0-9a-f]{24}$/.test(value);

function check(condition) {
  if (!condition) throw new Error("Invalid system-work fixture");
}

// One host and one price basis per replay. The input is a synthetic, ordered
// journal. The caller supplies validated eligibility and granted hard caps.
// The reducer cannot start a provider or write its decisions back to a host.
export function replay(input) {
  check(input?.schema === 1 && bounded(input.budget) && bounded(input.callCap));
  check(Array.isArray(input.events) && input.events.length <= 4096);
  const jobs = new Map();
  const pending = new Map();
  const receipts = [];
  let remaining = input.budget;
  let cursor = 0;

  for (const event of input.events) {
    check(event && opaque(event.source) && purposes.has(event.purpose));
    check(Number.isSafeInteger(event.revision) && event.revision > 0);
    const key = [event.source, event.revision, event.purpose].join("/");
    if (event.kind === "offer") {
      check(["user", "system"].includes(event.origin));
      if (event.origin === "system" || jobs.has(key)) continue;
      check(Array.isArray(event.eligible) && event.eligible.every(family => families.includes(family)));
      check(event.cap === null || (bounded(event.cap) && event.cap > 0));
      const available = new Set(event.eligible);
      const next = families.map((_, offset) => (cursor + offset) % families.length)
        .find(index => available.has(families[index]));
      if (event.cap === null || event.cap > input.callCap || event.cap > remaining || next === undefined) {
        const reason = next === undefined ? "no_family" : event.cap === null ? "unknown_cap" : "budget";
        pending.set(key, reason);
        continue;
      }
      pending.delete(key);
      remaining -= event.cap;
      cursor = (next + 1) % families.length;
      jobs.set(key, { source: event.source, revision: event.revision, purpose: event.purpose,
        family: families[next], cap: event.cap, settled: false });
      continue;
    }

    check(event.kind === "result" && families.includes(event.family) && outcomes.has(event.outcome));
    const job = jobs.get(key);
    check(job && job.family === event.family);
    // A receipt with unknown usage retains its reservation. A later final
    // result can settle the same run once the cost is known.
    check(event.spent === null || (bounded(event.spent) && event.spent <= job.cap));
    if (job.outcome !== undefined) check(job.outcome === event.outcome);
    if (job.settled) {
      check(event.spent === null || event.spent === job.spent);
      continue;
    }
    job.outcome = event.outcome;
    if (event.spent === null) continue;
    job.settled = true;
    job.spent = event.spent;
    remaining += job.cap - event.spent;
  }

  for (const job of jobs.values()) {
    receipts.push({ source: job.source, revision: job.revision, purpose: job.purpose,
      family: job.family, outcome: job.outcome ?? "pending",
      microfuel: job.spent ?? null, basis: job.settled ? "fixture-v1" : null,
      usageReason: job.settled ? null : "unsettled" });
  }
  return { policy: "small-families/1", remaining, nextFamily: families[cursor], receipts,
    pending: Array.from(pending, ([key, reason]) => ({ key, reason })) };
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  try {
    const input = JSON.parse(readFileSync(process.argv[2], "utf8"));
    process.stdout.write(JSON.stringify(replay(input), null, 2) + "\n");
  } catch {
    process.stderr.write("Could not replay the system-work fixture.\n");
    process.exitCode = 1;
  }
}
