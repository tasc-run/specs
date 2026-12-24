# Roadmap

**Early development — establishing the foundations.** Follow the [public project](https://github.com/orgs/tasc-run/projects/1) for active issues. The milestones below describe scope and evidence, without delivery dates. A working experiment in a later milestone does not close an earlier one.

## One device, many identities

Start with a pocket computer that works on its own. Imagine using a quiet desk layout for today's agenda, switching to a trail layout with a route and offline maps, then opening a short review in the evening. A cartridge could supply a launcher, apps, widgets, themes and offline content. A profile could change the layout without changing the card. The owner should be able to recover the device without any card or network.

Today, the [browser prototype](https://sim.tasc.run/) switches between Essential and Focus and keeps one local note. The browser lab can simulate cartridge insertion and ejection. The [draft manifest](../rfcs/0001-cartridge-manifest.md) lists app IDs. The [public catalog](https://registry.tasc.run/) contains an example. Physical cartridges, automatic profile changes and the daily dashboard are planned.

## What you can verify

- **Browser** — [Run the Rust or TinyGo Core as WebAssembly](https://sim.tasc.run/core/). Try the [keyboard and touch paths](interaction.md) and save a 512-byte note across Core restarts. Cartridge mode and Core mode keep their notes separately.
- **Timer packages** — Open Timer in [System Core](https://sim.tasc.run/core/). Choose the Rust or Go package under **Hardware lab** independently of the Core language. Disable the timer service to exercise missing requirements. Battery, GNSS, network and e-paper conditions in the lab are synthetic.
- **Calculator** — Compare [web controls and native pixels](https://ui.tasc.run/) with [System Core](https://sim.tasc.run/core/?app=calculator). The [SDK](https://github.com/tasc-run/core/tree/main/sdk) creates, builds, previews and installs Rust or Go guests. On compatible images, `pnpm firmware:widgets` in Workspace checks installation, update and removal without a firmware rebuild.
- **Local firmware experiment** — [Run QEMU](https://lab.tasc.run/). Both [Core implementations](../decisions/0002-selectable-core.md) run [Notes](../decisions/0003-bundled-notes.md) and [Timer](../decisions/0006-event-apps.md) guests. The [App Manager](../decisions/0004-local-app-manager.md) installs, updates and removes trusted local [`.tasc` packages](../rfcs/0002-app-package.md) on emulated flash. Try replacing Rust Timer with Go Timer. Check that the saved time survives and write access resets. QEMU stays local.
- **Native system screens** — [Open Home](https://sim.tasc.run/core/) and choose **Settings**. Text size and theme persist through restarts and Core switches in browser storage or on local QEMU flash. Home, Status, About, Notes, Settings and Timer share the firmware renderer and four [Tasc Terminal sizes](https://github.com/tasc-run/core/tree/main/firmware/fonts) with the browser. Run `pnpm firmware:ui` in Workspace for system frames and `pnpm firmware:test` for the full suite including Timer.
- **Panel capabilities** — Open **Device & display** to compare panel specifications with active output. Both cores support [display feature queries](../decisions/0005-device-capabilities.md#display-capabilities). The browser lab can preview region updates of the two-tone image. Physical refresh and gray levels still require device work.
- **Device and power** — Open **Settings → Device** to see how initialized services respond to [battery and sensor policy](../decisions/0005-device-capabilities.md#power-and-sensor-policy). Try simulated sleep or attach a virtual controller in [Hardware lab](https://docs.tasc.run/#hardware-lab).
- **Shared controls** — Try [Tasc Terminal on the web](https://docs.tasc.run/#note-preview). Compare the four text sizes and UTF-8 byte budget with Notes.
- **Blocked on hardware** — [Core #1](https://github.com/tasc-run/core/issues/1) needs a physical T-Deck Pro. Record the board revision and original firmware before measuring input, display, memory, power and radios. Keep emulator builds off the board.
- **Open for review** — [Decide how missing apps are handled](https://github.com/tasc-run/specs/issues/1) and [reject stale companion previews](https://github.com/tasc-run/link/issues/1). These decisions affect safe offline use.

## Milestones

| Stage | Status and next evidence |
| --- | --- |
| M0 · Bootstrap | Open. Public repositories, governance, design assets, CI for Core and Web, and repeatable pnpm checks exist. Verify the proposed Nx orchestration and contributor automation against clean, independent checkouts before relying on them. |
| M1 · Runtime | Experimental. Both cores check [device profiles and app requirements](../decisions/0005-device-capabilities.md). Validate physical drivers, input and display contracts, ABI and memory limits. System frames match in QEMU and WebAssembly with the same inputs. Repeat the test on hardware. |
| M2 · Tasc UI | Eleven native and Astro controls share a [design contract](https://github.com/tasc-run/core/tree/main/src/ui). Guests can render a countdown or a [restricted TSX button grid](../decisions/0006-event-apps.md#button-grid-view) with native focus. Extend composition and measure e-paper redraws on hardware. |
| M3 · Applications | Experimental. Trusted event apps have a private state word and release-specific grants. Calculator uses [typed queries and versioned SQLite tables](../decisions/0007-private-sqlite.md) on both firmware builds and separate browser storage in System Core. Its 32-byte clipboard is volatile. The same Timer and Calculator packages run in System Core and local QEMU. Run `pnpm firmware:sqlite` to check isolation, additive migrations, queries, reboot and [QEMU memory usage](https://github.com/tasc-run/core/blob/main/docs/sqlite.md). The [SQL3 paging experiment](../decisions/0007-private-sqlite.md#sql3-paged-descriptor) keeps the 512-byte window while Ledger addresses eight pages. Measure memory, write latency and flash wear on hardware before raising the 16 KiB file limit. Validate signed packages, third-party isolation, recovery and installation on removable storage. Prove a safe return to the launcher when physical media or an app is missing. |
| M4 · Everyday computing | Planned. Build Today, contextual profiles, widgets and Ambient Display. Make Daily Review readable offline and separate recorded facts, open tasks and optional suggestions. |
| M5 · Connectivity | Fixture previews only. Test iOS pairing, small BLE commands, larger Wi-Fi transfers, offline conflict handling and an optional self-hosted Gateway. Keep AI and MCP access opt-in. |
| M6 · Outdoor and audio | Planned. Verify offline map viewing, GNSS logging and GPX export independently of routing. Expose audio through a system service for external players. |
| M7 · Extensibility | Planned. Validate third-party registries, SDK compatibility, mesh radios, accessories and another board. Check feature discovery and fallback behavior on a second hardware profile. |

Propose changes through [public RFCs](../rfcs/README.md). File an issue when there is a specific decision, defect or reproducible test to track.
