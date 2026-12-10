# Work systems

A Mission can wait for a project event or a person’s answer between sessions. The release-guide example uses shipped Mission commands. The review and batch examples use the pinned program engine. Render an example from the root of this repository.

```sh
node src/cli.ts text examples/systems/dependency-gate.json
node src/cli.ts render examples/systems/dependency-gate.json --out /tmp/work-systems
```

The same JSON describes the steps and connections in both outputs. Use the light and dark SVG files in READMEs, websites, and native image views. The text command prints the steps and their connections in one column. A terminal or screen reader can follow their order without color or a font download.

## Check a guide after each release

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="release-guide-dark.svg">
  <img src="release-guide-light.svg" alt="A release wakes the guide check. Its checkpoint selects one next wake, either another release or the answer to its question.">
</picture>

A project maintainer wants the first exercise in a guide to keep working. Create the Mission once from the project directory on a host with Vapor, Rex and an eligible subscription. The brief tells the agent what to check, when to ask a person, and which event to wait for after a pass. [Host setup and checkpoints](https://github.com/vaportown/vapor/blob/35c266f5f6b604c68f6ef58ba058bd35f567330b/docs/missions.md)

```sh
vapor mission create guide \
  'After a release, try the first exercise. Fix steps you can verify. If a choice needs me, ask in Forum and checkpoint on the question. Otherwise checkpoint on the next release.published event.' \
  --title 'Check the first exercise' --event release.published \
  --class routine --daily-fuel 60 --capacity 90 --estimate 30
vapor mission signal guide release.published v1.8.0
vapor mission show guide
vapor mission passes guide
```

If the publishing script retries, send the same release ID. Several releases arriving during one pass can share a follow-up for the latest ID. The history records the result and measured Fuel as the pass settles. An unanswered question waits for its linked answer. If the Mission cannot cover its estimate, its host keeps the wake until refill or a grant covers it. [Editable diagram](release-guide.json) · [Mission CLI and limits](https://github.com/vaportown/vapor/blob/35c266f5f6b604c68f6ef58ba058bd35f567330b/docs/missions.md)

To replay those transitions without a subscription, unpack the macOS arm64 release on a Mac and run the command below from a checkout of Vapor at its `v0.7.12` tag. Supply the directory containing the unpacked executables. The journey uses the release CLI, daemon and bundled Trail binary with local stand-ins for Rex and Claude. It exercises a daemon restart, a Forum answer, a duplicate named event, and a measured overrun followed by one grant. [Host binaries](https://github.com/vaportown/vapor/releases/tag/v0.7.12) · [Executable replay](https://github.com/vaportown/vapor/blob/35c266f5f6b604c68f6ef58ba058bd35f567330b/scripts/test-mission-lifecycle.py)

```sh
python3 scripts/test-mission-lifecycle.py ./vapor-v0.7.12-aarch64-apple-darwin --case lifecycle
```

## Review a change

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="dependency-gate-dark.svg">
  <img src="dependency-gate-light.svg" alt="A build branches into testing and review. Both must pass before the summary.">
</picture>

Start the build. A successful build releases testing and review to run independently. The summary waits for both. A failed check skips the summary while the other check can finish. With a cycle in the prerequisites, the example program asks for a decision. [Editable diagram](dependency-gate.json) · [Scheduler program](https://github.com/vaportown/vapor/blob/95c5588dc48d8db1c47018914e1b52029649c55a/crates/vapor-program/tests/programs/tasks/t12_scheduler.js)

The scheduler accepts a `plan` entry. Its `body.tasks` names the prerequisites of each task. For this diagram the body is:

```json
{"tasks":{"build":[],"tests":["build"],"review":["build"],"summarize":["tests","review"]}}
```

A `task.done` entry names the task and reports success or failure. The scheduler returns proposed session starts, up to its concurrency limit. The engine test exercises a five-task graph with a shared prerequisite, a failed check, and a skipped dependent. [Scheduler replay](https://github.com/vaportown/vapor/blob/95c5588dc48d8db1c47018914e1b52029649c55a/crates/vapor-program/tests/engine/tasks.rs#L399)

## Compare items in a batch

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="compare-items-dark.svg">
  <img src="compare-items-light.svg" alt="One session runs per item. The collector returns one ordered report for the current round.">
</picture>

Give the program a list of distinct item names, such as `["alpha","beta"]`, in a `fanout.start` entry's `body.items`. It requests one session per item. Results may arrive in any order. The collector emits a report in input order once every item in the current round has a result. A new start replaces the round. The collector ignores late results from previous rounds and duplicate results for the same item. [Editable diagram](compare-items.json) · [Batch program](https://github.com/vaportown/vapor/blob/95c5588dc48d8db1c47018914e1b52029649c55a/crates/vapor-program/tests/programs/tasks/t08_fan_out_in.js)

The replay uses small, nonempty lists with distinct, trusted keys. A reusable template also needs input validation, a maximum batch size, and an explicit outcome for a missing result. A production version should write a completed report to the Mission and honor the person's completion notification preference. [Batch replay](https://github.com/vaportown/vapor/blob/95c5588dc48d8db1c47018914e1b52029649c55a/crates/vapor-program/tests/engine/tasks.rs#L227)

## Share short model jobs

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="system-model-work-dark.svg">
  <img src="system-model-work-light.svg" alt="Each finished turn can reserve Fuel on the next eligible small model or wait until its constraints change.">
</picture>

A turn digest needs one model and a small share of the host's budget. This offline example reads a synthetic journal on Node 24. It records which small model would take each job and accounts for its measured cost. [Editable diagram](system-model-work.json) · [Replay program](system-model-work.mjs) · [Example journal](system-model-work.fixture.json)

```sh
node examples/systems/system-model-work.mjs examples/systems/system-model-work.fixture.json
```

The three completed jobs use Sonnet, Terra, and Hydrogen in order. They spend 3, 2, and 4 microfuel out of 12. One job waits for a known cost limit and another for an eligible model. A duplicate offer and a duplicate result leave the ledger unchanged. A system-generated turn creates no further job.

To adapt the fixture, offer a new opaque source ID and revision with a purpose, an eligible family list, and a hard per-call limit. Multiple logins for one model give its family one place in the order. A result must identify the same source, revision, purpose, and selected family. Uncertain usage keeps the reservation until a later reading settles it. The output identifies the synthetic price basis and records no prompt or output text.

This reference uses the eligibility and limits supplied by the fixture. A live host needs to verify vendor and tool permissions, lease a harness, enforce spending limits, and persist its decision before starting a short-lived Rex pane. The example makes no provider calls or changes to the host.

## Control flow

Classify each decision by what it controls. A work system can compose any number of these operations. The rows describe common decisions in the Mission fixtures. They do not enumerate every workflow pattern.

| Operation | Decision | Example in the engine suite |
| --- | --- | --- |
| Sequence | Which step follows a successful step? | Plan, build, then review (T10). |
| Choice | Which one of the alternative paths applies? | Route each approval request by its command prefix (T05). |
| Parallel branches and join | Which separately defined tasks may run together, and which results must arrive before the next task? | Run test and review once their shared prerequisite finishes (T12). |
| For each | How many instances of the same task does this input create? | Start one session per item in a round (T08). |
| Bounded repetition | When should this attempt repeat, and when must it stop? | Retry a failed build up to the limit, then ask for a decision (T04). |
| Wait for an event | Which incoming signal permits progress? | Wait for the current debounce timer and ignore superseded timers (T09). |

A Fuel ceiling, maximum concurrency, and effect deduplication constrain these operations. Record those limits on the system that uses them. Record the failure outcome beside each join or retry. The distinction between named parallel branches and item-driven repetition also appears in the parallel and map states of the Amazon States Language. SCXML describes event-driven transitions and parallel regions. The Workflow Patterns research catalog covers more specialized joins and cancellation. [Amazon States Language](https://states-language.net/spec.html) · [W3C SCXML](https://www.w3.org/TR/scxml/) · [Workflow control-flow patterns](https://pure.tue.nl/ws/files/2456784/710796038377571.pdf)

## Replay the programs

From a checkout of `vaportown/vapor` at `95c5588dc48d8db1c47018914e1b52029649c55a`, run:

```sh
cargo test --locked -p vapor-program --test engine tasks::
```

The tests execute JavaScript on Vapor's pinned engine and assert the effects it returns. The checked revision exposes the engine as a library. Live dispatch needs the confined worker and daemon integration. A diagram file is presentation data. Importing a work system, persisting it, and starting sessions from the app require separate implementation. [Program contract and runtime status](https://github.com/vaportown/vapor/blob/95c5588dc48d8db1c47018914e1b52029649c55a/docs/programs.md)
