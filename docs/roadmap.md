# Roadmap

Early development — establishing the foundations.

| Stage | Evidence needed |
| --- | --- |
| M0 · Foundations | Public contribution and security processes, linked repositories and repeatable local checks. The draft cartridge examples must agree across Specs, Core and Registry. |
| Next · Host experiments | Review the cartridge model in public. Define compatibility, capability boundaries and missing-application handling before connecting cartridges to the installer. |
| Hardware validation required | Record board revision, toolchain, power conditions, boot logs, memory measurements and input/display checks on a LILYGO T-Deck Pro. |
| Experimental · Firmware | Run [WebAssembly Notes modules](../decisions/0003-bundled-notes.md) on both cores in QEMU. Check [local installation, updates and removal](../decisions/0004-local-app-manager.md), [permissions](../rfcs/0002-app-package.md), storage and display compatibility across restarts. |
| Planned · Platform | Explore native services, publisher authentication, app isolation, TSX compilation, UI and SDK, companion integration and an optional personal gateway. |

These stages describe intended outcomes. No device or application compatibility is claimed. Track concrete work in [open issues across Tasc](https://github.com/issues?q=is%3Aissue%20is%3Aopen%20org%3Atasc-run). Propose design changes through [RFCs](../rfcs/README.md).
