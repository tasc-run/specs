# Device interaction study

**Draft · browser and local QEMU evidence for Notes. Hardware validation pending.** A user should be able to complete a routine action from the device itself, even when the network, companion and development tools are unavailable. Aim for three interactions or fewer for frequent tasks such as opening Notes, returning to the launcher or changing profiles. Keep confirmation for data loss and permission changes.

## Navigation

The [cartridge prototype](https://sim.tasc.run/) and [WebAssembly Core](https://sim.tasc.run/core/) share the [T-Deck Pro key layout](https://github.com/tasc-run/core/tree/main/simulator). The shortcuts below are Tasc design choices. The board's input driver still needs validation.

| Intent | Touch | Simulated keyboard |
| --- | --- | --- |
| Open Notes from Home | Tap Notes | N |
| Move through a menu | Tap the desired item to open it | Alt then E (2) moves up, Alt then X (8) moves down |
| Open the focused item | Tap the item | Enter |
| Go back | Top-left arrow | Alt then Backspace |
| Return to the launcher | Top-right house | Alt then Enter |

Back leaves the current view. Home returns to the launcher. They lead to the same place in the current one-level apps. When nested views arrive, Back should restore the parent and its focus. Neither action may silently drop a draft. In Notes, plain Backspace edits text, Enter adds a line and the two number combinations type 2 and 8. Cartridge mode autosaves. Core mode has an explicit Save action.

## Next shared test

Use Notes to compare a browser, a QEMU run and a physical board. Keep the results separate.

1. Launch without Wi-Fi. Open Notes using only the device controls. Repeat by touch. Check that focus is visible without relying on color.
2. Enter accented text, a line break and a digit. Delete a character. Cancel an attempt to leave an unsaved draft and check that the text and caret survive.
3. Save, leave, reopen and restart. Check the same local note. Changing a profile should preserve shared data without exposing a different profile's private data.
4. Record input intent, resulting view, focus, changed pixels and refresh request. Compare Rust and TinyGo on the same input sequence. The hardware adapter should translate key positions to intents so applications stay portable.
5. On a real board, measure missed or repeated presses, touch targets, refresh latency, ghosting and power. Compare typing, an idle clock and a static image. Use those observations to tune a visual e-paper mode in the simulator.

## Notes in System Core

[System Core](https://sim.tasc.run/core/) and the two local QEMU builds share the [native Notes renderer](https://github.com/tasc-run/core/blob/main/firmware/main/ui.c). The browser runs the renderer as WebAssembly. The text editor supplies input and selection. The separate cartridge prototype uses HTML and CSS.

Use the same note, selection and write access at each of the four [Tasc Terminal sizes](https://github.com/tasc-run/core/tree/main/firmware/fonts). Check that the title, status, controls, line wraps and caret move together. Compare 9,600 bytes per frame at 240 × 320 before theme colors or viewport scaling. Run `pnpm firmware:ui` in Workspace for both cores with temporary flash.

Size calibration approximates panel geometry. A shared focus model, native input adapter, command palette, partial-refresh policy and calibrated e-paper simulation remain planned. Applications should describe changes to the UI. The system should own physical panel updates and power policy.
