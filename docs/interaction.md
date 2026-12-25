# Device interaction study

**Draft · browser and local QEMU evidence for the system screens. Hardware validation pending.** A user should be able to complete a routine action from the device itself, even when the network, companion and development tools are unavailable. Aim for three interactions or fewer for frequent tasks such as opening Notes, returning to the launcher or changing profiles. Keep confirmation for data loss and permission changes.

## Navigation

The [cartridge prototype](https://sim.tasc.run/) and [WebAssembly Core](https://sim.tasc.run/core/) share the [T-Deck Pro key layout](https://github.com/tasc-run/core/tree/main/simulator). The shortcuts below are Tasc design choices. The board's input driver still needs validation.

| Intent | Touch | Simulated keyboard |
| --- | --- | --- |
| Open Notes from Home | Tap Notes | N |
| Open Settings in System Core | Tap Settings below Notes | From the first row move up three rows with Alt then E and press Enter |
| Open the event app | Tap Timer or the selected app below Settings | From the first row move up twice with Alt then E and press Enter |
| Open Organizer | Tap Organizer on Home | From the first Home row press Alt then E, then Enter |
| Move a virtual cartridge | Save changes and eject before choosing Device A or Device B. Insert and approve access on that device. | Use the [cartridge panel](https://sim.tasc.run/core/#cartridge-lab) to select Organizer apps, note, agenda, Calculator history, Contacts and read-only access. |
| Open Calendar, Clock or Tasks | In Organizer use Prev, Open and Next. Review the release fingerprint on first launch. | Use Up or Down to select an installed app, then Enter |
| Add an appointment | Choose New, edit the title, date and time, select a reminder and repeat, then Save | Activate the left action for New. Enter advances each field. Use arrows to change the reminder and repeat. |
| Acknowledge a reminder | Open Organizer → Notifications and select Dismiss | Select Notifications and press Enter to open it. Press Enter to dismiss the selected alert. |
| Set the clock | Settings → Date & time | From the first Settings row move up twice and press Enter |
| Change language or permissions | Settings → Preferences | From the first Settings row move up once and press Enter |
| Change a paused Timer preset | Tap a preset arrow | Alt then E or X |
| Start or pause Timer | Tap Start or Pause | Enter |
| Change text size or theme | Tap a row’s left or right arrow | Move with Alt then E or X and press Enter to cycle |
| Inspect a device | Settings → Device, then Prev or Next | Select Device, Enter, then Alt and E or X |
| Change a power preference | Settings → Power, then tap a toggle | Select Power, Enter, then select a row and press Enter |
| Simulate sleep and wake | Power → Sleep now, then tap | Enter on Sleep now, then press a key |
| Move through a menu | Tap the desired item to open it | Alt then E (2) moves up, Alt then X (8) moves down |
| Open the focused item | Tap the item | Enter |
| Go back | Top-left arrow | Alt then Backspace |
| Return to the launcher | Top-right house | Alt then Enter |

In [Organizer](../decisions/0009-organizer.md), the three actions at the bottom change with the current screen. On a computer keyboard, use `[`, Enter and `]` in the simulator, or F1, Enter and F2 in the local QEMU monitor. Use the visible controls when typing text. The device key mapping still needs a physical test.

Back returns to a parent view and Home returns to the launcher. Save edits before leaving. In Notes, plain Backspace edits text, Enter adds a line and the two number combinations type 2 and 8. Cartridge mode autosaves. Core mode has an explicit Save action.

## Declarative app controls

Open [Calculator](https://ui.tasc.run/) and use the HTML controls to enter `6 × 7 =`. Check the result against the native display. Repeat in [System Core](https://sim.tasc.run/core/?app=calculator) with touch disabled, using the [simulated keyboard sequence](https://github.com/tasc-run/workspace/blob/main/docs/index.md#calculator-and-the-app-sdk). Core compiles [system TSX templates](https://github.com/tasc-run/core/tree/main/src/ui) for screens and overlays. Within a grid app, the [compiled grid](../decisions/0006-event-apps.md#button-grid-view) supplies button labels and actions. The host moves focus and routes input to the guest. Notes and Timer use dedicated editor and countdown templates.

## Next shared test

Use Notes to compare a browser, a QEMU run and a physical board. Keep the results separate.

1. Launch without Wi-Fi. Open Notes using only the device controls. Repeat by touch. Check that focus is visible without relying on color.
2. Enter accented text, a line break and a digit. Delete a character. Cancel an attempt to leave an unsaved draft and check that the text and caret survive.
3. Save, leave, reopen and restart. Check the same local note. Changing a profile should preserve shared data without exposing a different profile's private data.
4. Record input intent, resulting view, focus, changed pixels and refresh request. Compare Rust and TinyGo on the same input sequence. The hardware adapter should translate key positions to intents so applications stay portable.
5. On a real board, measure missed or repeated presses, touch targets, refresh latency, ghosting and power. Compare typing, an idle clock and a static image. Use those observations to tune a visual e-paper mode in the simulator.

## System typography and navigation

[System Core](https://sim.tasc.run/core/) and the two local QEMU builds share the [native renderer for Home, Status, About, Notes, Settings, Date & time, Organizer and Timer](https://github.com/tasc-run/core/blob/main/firmware/main/ui.c). The browser runs the renderer as WebAssembly. The text editor supplies input and selection. The separate cartridge prototype uses the same face and reading sizes with HTML controls. Its TrueType rasterization can differ from the 1-bit display.

Open **Home → Settings**. Set **Text size** to 12, 14, 15 or 17 px. Use the body size for menu rows, values and actions. Use one step up for headings and keep captions at least 12 px. In each size, tap each Home row and check that Back restores the same selection. Test the same sequence with the keyboard. Repeat after changing Core and restarting. The two browser modes share their local text size.

In Settings, **Theme** cycles through System, Light and Dark. Check that System follows host appearance and the two explicit choices stay fixed when the host changes. With a fresh profile expect 15 px and System. Changes take effect immediately. Back and Home both restore focus to Settings. Browser Core and firmware each persist their own choices. Verify the firmware settings on the same virtual flash with a different Core and confirm the saved note survives. If a preference write fails, keep the current display usable and show **Not saved**.

In Timer, pick a preset and start the countdown. Back or Home should pause it. Enable auto-save, reopen the saved countdown and compare its remaining time on both cores. Use a paused countdown for pixel comparisons. On fresh QEMU flash install the Timer package first.

Use matching inputs when checking pixels. On Status and About, the browser identifies WebAssembly and browser storage, while firmware supplies memory, build and target information. The shared test runs the WebAssembly renderer with those same firmware values.

Use the same note, selection and write access at each of the four [Tasc Terminal sizes](https://github.com/tasc-run/core/tree/main/firmware/fonts). Check that the title, status, controls, line wraps and caret move together. Compare 9,600 bytes per frame at 240 × 320 before theme colors or viewport scaling. Run `pnpm firmware:ui` in Workspace for both cores with temporary flash.

Size calibration approximates panel geometry. In Hardware lab, select Partial preview and change only one character. Check the update bounds and watch the next change after five partial updates request a full frame. Repeat navigation with Touch off, Buttons and Trackball. A command palette, real input drivers and calibrated e-paper timing remain planned. Applications should describe changes to the UI. The system should own physical panel updates and power policy.
