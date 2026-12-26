# Roadmap

**Early development — establishing the foundations.** Follow the [public project](https://github.com/orgs/tasc-run/projects/1) for active issues. The milestones below describe scope and evidence, without delivery dates. A working experiment in a later milestone does not close an earlier one.

## Help wanted

The [contributors page](https://tasc.run/contributors/#start) lists small changes that can be checked on a computer. Each issue includes setup instructions and acceptance checks. Read the issue and recent comments before starting work.

- [Core #3](https://github.com/tasc-run/core/issues/3) checks UTC separators in the Rust and Go host suites.
- [Core #4](https://github.com/tasc-run/core/issues/4) covers a failed WebAssembly download in the simulator.
- [Find #1](https://github.com/tasc-run/find/issues/1) explains two synthetic relay inputs on either side of expiry.
- [Gateway #1](https://github.com/tasc-run/gateway/issues/1) checks how sync treats a completely empty remote inventory.

## One device, many identities

Start with a pocket computer that works on its own. Imagine using a quiet desk layout for today's agenda, switching to a trail layout with a route and offline maps, then opening a short review in the evening. A cartridge could supply a launcher, apps, widgets, themes and offline content. A profile could change the layout without changing the card. The owner should be able to recover the device without any card or network.

Today, the [browser prototype](https://sim.tasc.run/) switches between Essential and Focus and keeps one local note. In a separate [System Core lab](https://sim.tasc.run/core/#cartridge-lab), a virtual cartridge can carry apps and data between simulated devices. The [draft manifest](../rfcs/0001-cartridge-manifest.md) lists app IDs. The [public catalog](https://registry.tasc.run/) contains an example. Physical cartridges, automatic profile changes and the daily dashboard are planned.

## What you can verify

- **Browser** — [Run the Rust or TinyGo Core as WebAssembly](https://sim.tasc.run/core/). The same Timer, [Calculator](https://sim.tasc.run/core/?app=calculator), [Ledger](https://sim.tasc.run/core/?app=ledger) and [Contacts](https://sim.tasc.run/core/?app=contacts) packages run here and in local QEMU. Try the [keyboard and touch paths](interaction.md) and save a 512-byte note across Core restarts. Cartridge mode and Core mode keep their notes separately.
- **Offline tools** — Create a 16-item list in [Pack](https://sim.tasc.run/core/?app=pack). Check two items, reopen the list, then reset the checks without losing the names. Convert 10 km to 6.214 mi in [Units](https://sim.tasc.run/core/?app=units).
- **[Find my device](https://sim.tasc.run/core/?app=finder)** — Pair a virtual phone in Settings and try ringing or a [separation alert](location.md#local-simulation). Local QEMU runs the same exercise with both cores. Bluetooth, physical alerts and remote finding remain unverified.
- **[Tasc Find](https://find.tasc.run/)** — Check the [protocol](https://github.com/tasc-run/find/blob/main/docs/find-network.md) with the [standalone relay kit](https://github.com/tasc-run/find/tree/main/find) without Tasc OS. Enable two virtual repeaters, compare a device fix with a witness report and try a gateway outage. Both Core builds also run the [serial bench](https://github.com/tasc-run/core/tree/main/firmware/relay). See the [international setup and regional hardware guides](https://find.tasc.run/guide/).
- **[Field lab](https://docs.tasc.run/#field-lab)** — In [Trail](https://sim.tasc.run/core/?app=trail), compare a simulated fix with a stale one. Queue text in [Mesh](https://sim.tasc.run/core/?app=mesh) or sample coordinates in [Find Me](https://sim.tasc.run/core/?app=find-me). Deliver or drop the message and check the receiving device on the same virtual network. No radio transmission or emergency response occurs in the browser.
- **[Organizer](../decisions/0009-organizer.md)** — The browser starts with [Calendar](https://sim.tasc.run/core/?app=calendar), [Clock](https://sim.tasc.run/core/?app=clock) and [Tasks](https://sim.tasc.run/core/?app=tasks) installed. In local QEMU, install them through App Manager. Review category access, create a repeating appointment, complete a task and dismiss an alarm. The three packages share 32 system records. Try quiet mode, priority and simulated wake. Run `pnpm firmware:calendar` in Workspace against both frozen QEMU builds. See the [usage and migration guide](https://github.com/tasc-run/core/blob/main/docs/calendar.md).
- **Device time** — Use manual time or simulated GPS in Settings. Check seasonal changes, fallback offsets and world clocks. The [offline lookup](https://github.com/tasc-run/core/blob/main/docs/time-zones.md) covers small areas around 444 reference points. Verify physical receiver timing, RTC drift and wake behavior on the first board.
- **Timer packages** — Open Timer in [System Core](https://sim.tasc.run/core/). Choose the Rust or Go package under **Hardware lab** independently of the Core language. Disable the timer service to exercise missing requirements. Battery, GNSS, network and e-paper conditions in the lab are synthetic.
- **Declarative UI** — [Core](https://github.com/tasc-run/core/tree/main/src/ui) compiles TSX templates for system and app screens into the native renderer. Calculator declares a stack, two text bindings and a grid of up to 20 buttons in [a restricted TSX view](https://ui.tasc.run/#sdk). The runtime handles layout, focus, input and rendering. Compare [web controls and native pixels](https://ui.tasc.run/) with [System Core](https://sim.tasc.run/core/?app=calculator). The [SDK](https://github.com/tasc-run/core/tree/main/sdk) creates, builds, previews and installs Rust or Go guests. On compatible images, `pnpm firmware:widgets` in Workspace checks installation, update and removal without a firmware rebuild.
- **Local firmware experiment** — [Run QEMU](https://lab.tasc.run/). Both [Core implementations](../decisions/0002-selectable-core.md) run [Notes](../decisions/0003-bundled-notes.md) and [Timer](../decisions/0006-event-apps.md) guests. The [App Manager](../decisions/0004-local-app-manager.md) installs, updates and removes trusted local [`.tasc` packages](../rfcs/0002-app-package.md) on emulated flash. Try replacing Rust Timer with Go Timer. Check that the saved time survives and write access resets. QEMU stays local.
- **Native system screens** — [Open Home](https://sim.tasc.run/core/) and choose **Settings**. Text size and theme persist through restarts and Core switches in browser storage or on local QEMU flash. Home, Status, About, Notes, Settings and Timer share the firmware renderer and four [Tasc Terminal sizes](https://github.com/tasc-run/core/tree/main/firmware/fonts) with the browser. Run `pnpm firmware:ui` in Workspace for system frames and `pnpm firmware:test` for the full suite including Timer.
- **Panel capabilities** — Open **Device & display** to compare panel specifications with active output. Both cores support [display feature queries](../decisions/0005-device-capabilities.md#display-capabilities). The browser lab can preview region updates of the two-tone image. Physical refresh and gray levels still require device work.
- **Device and power** — Open **Settings → Device** to see how initialized services respond to [battery and sensor policy](../decisions/0005-device-capabilities.md#power-and-sensor-policy). Try simulated sleep or attach a virtual controller in [Hardware lab](https://docs.tasc.run/#hardware-lab).
- **Shared controls** — Try [Tasc Terminal on the web](https://docs.tasc.run/#note-preview). Compare the four text sizes and UTF-8 byte budget with Notes.
- **Blocked on hardware** — [Core #1](https://github.com/tasc-run/core/issues/1) needs a physical T-Deck Pro. Record the board revision and original firmware before measuring input, display, memory, power and radios. Keep emulator builds off the board.
- **Open for review** — [Decide how missing apps are handled](https://github.com/tasc-run/specs/issues/1) and [reject stale companion previews](https://github.com/tasc-run/link/issues/1). These decisions affect safe offline use.

## Virtual cartridges

[Try encrypted storage](https://sim.tasc.run/core/?secure=1#cartridge-lab) across profiles A–Z. Follow the [Secure Storage walkthrough](https://docs.tasc.run/#secure-storage) to move a sample contact from A to B to C and back. A guest needs only the cartridge code. Each private profile stays locked during guest access. Existing records stay where they were written. There is no automatic migration or synchronization.

The [firmware storage path](../decisions/0013-secure-storage.md#device-boundary) authenticates the same encrypted file in Core on Rust and TinyGo. Local QEMU uses a temporary FAT volume in PSRAM. The experimental microSD driver targets T-Deck Pro V1.0 and V1.1. [Hardware validation](https://github.com/tasc-run/core/issues/1) still needs to cover the shared SPI bus, key handling and recovery after an interrupted save.

[Run the two-device lab](https://sim.tasc.run/core/#cartridge-lab) with [virtual media](../decisions/0010-virtual-cartridges.md). Launch Calendar, Clock and Tasks directly or keep a local installation. Take a note and an agenda from A to B, or attach a photo, offline map or SQLite export. Installed Calculator can open [its private SQLite history](../decisions/0011-portable-sqlite.md) directly on the cartridge. The same image can hold a separate [Contacts address book](../decisions/0012-portable-contacts.md) across four SQL3 windows. Both databases work in the browser and local QEMU. Ejecting restores local data. Use sample data only. Attachments are files to carry, with offline map viewing still planned.

[The broader proposal](../rfcs/0003-portable-cartridges.md) includes multiple independent collections, live file access and retained reminders. Validate removal, recovery, confidentiality and physical media before relying on real cartridges.

## Application checks in QEMU

Run these commands from [Workspace](https://github.com/tasc-run/workspace/blob/main/docs/index.md#run-tasc-locally) after preparing both firmware builds. The [mapped storage driver](../decisions/0007-private-sqlite.md#checkpoint-and-recovery) appends changed blocks and caps each local SQLite file at 64 KiB. [SQL3](../decisions/0007-private-sqlite.md#sql3-paged-descriptor) exposes up to 64 logical pages through a 512-byte window.

| Command | What it checks |
| --- | --- |
| `pnpm firmware:secure` | Encrypted local storage, cartridge transfer, upgrade across SDK languages and guest isolation across three devices |
| `pnpm firmware:sqlite` | [Typed queries, versioned migrations](../decisions/0007-private-sqlite.md), isolation, reboot and [memory use](https://github.com/tasc-run/core/blob/main/docs/sqlite.md) |
| `pnpm firmware:portable-db` | Calculator’s portable SQL2 history between devices, separate from local history |
| `pnpm firmware:contacts` | A 64-slot directory across package and Core changes |
| `pnpm firmware:portable-contacts` | The SQLite address book on two devices with both Core implementations |
| `pnpm firmware:capacity` | 2,048 Ledger entries across zone rotation, a guest update and reboot |

## Milestones

| Stage | Status and next evidence |
| --- | --- |
| M0 · Bootstrap | Open. Public repositories, governance, design assets, CI for Core and Web, and repeatable pnpm checks exist. Verify the proposed Nx orchestration and contributor automation against clean, independent checkouts before relying on them. |
| M1 · Runtime | Experimental. Both cores check [device profiles and app requirements](../decisions/0005-device-capabilities.md). Validate physical drivers, input and display contracts, ABI and memory limits. System frames match in QEMU and WebAssembly with the same inputs. Repeat the test on hardware. |
| M2 · Tasc UI | Eleven native and Astro controls share a [design contract](https://github.com/tasc-run/core/tree/main/src/ui). TSX templates cover system screens, Notes, Timer and Organizer. Grid apps use a [restricted TSX subset](../decisions/0006-event-apps.md#button-grid-view) with native focus. Extend the guest vocabulary and measure e-paper redraws on hardware. |
| M3 · Applications | Experimental. Trusted event apps have a private state word and release-specific grants. Calculator has a volatile 32-byte clipboard. [Storage checks](#application-checks-in-qemu) cover local and portable databases. Measure memory, write latency, recovery after power loss and erase endurance on physical hardware. Validate signed packages, third-party isolation, recovery and installation on removable storage. Prove a safe return to the launcher when physical media or an app is missing. |
| M4 · Everyday computing | Experimental. [Organizer](../decisions/0009-organizer.md) introduces shared scheduling, reminders and permissions. Validate real sleep and wake on hardware. Build Today, contextual profiles, widgets and Ambient Display. Make Daily Review readable offline and separate recorded facts, open tasks and optional suggestions. |
| M5 · Connectivity | [Link](https://link.tasc.run/) and [Gateway](https://gateway.tasc.run/) preview offline changes using sample files. Validate [nearby recovery](location.md#finding-a-lost-t-deck) on hardware. Validate the [Tasc Find](https://github.com/tasc-run/find) radio profile on three boards, measure listening power before solar deployment and review unwanted tracking protections. Test iOS pairing, small BLE commands, larger Wi-Fi transfers, offline conflict handling and an optional self-hosted Gateway. Keep AI and MCP access opt-in. |
| M6 · Outdoor and audio | Experimental. Trail reads simulated fixes. Local QEMU replays receiver data for position, time and signal loss. Validate the [onboard GPS driver](https://github.com/tasc-run/core/tree/main/firmware/drivers/gnss/) and USB console on V1.0 and V1.1, then test offline maps, GNSS logging and GPX export independently of routing. Expose audio through a system service for external players. |
| M7 · Extensibility | Experimental. Validate the [serial bridge](https://github.com/tasc-run/core/tree/main/tools/board/mesh) with external Meshtastic and MeshCore companions. Check the onboard SX1262 status probe and repeat microSD reads on each PCB. Standalone radio messaging remains planned. [Lost-device recovery](location.md#finding-a-lost-t-deck) is a separate feasibility study. Validate third-party registries, SDK compatibility, accessories and another board. Check feature discovery and fallback behavior on a second hardware profile. |

Propose changes through [public RFCs](../rfcs/README.md). File an issue when there is a specific decision, defect or reproducible test to track.
