# 0001 · Start with host-side fixtures

**Status** · Applied to M0 experiments only.

Hardware availability should not prevent review of the proposed cartridge model. Start with decoded JSON examples and a read-only host inspector. Keep the examples deterministic, usable offline and free of executable payloads.

This choice permits testing without a board. It provides no evidence about embedded memory, input, display, packaging, security isolation or power use. Revisit it when a target loader and reproducible device measurements exist.
