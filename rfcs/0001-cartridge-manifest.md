# 0001 · Cartridge manifest

**Draft** · Experimental, for host evaluation only.

Can a person describe a set of applications without a network connection or an account? A small manifest lets us test that question before choosing how applications are packaged.

```json
{
  "format": "tasc.cartridge.v0",
  "id": "field-notes",
  "applications": ["notes", "clock"]
}
```

## Decoded JSON rules

- **shape** — A manifest is a JSON object with exactly three keys, `format`, `id` and `applications`.
- **format** — The only recognized string is `tasc.cartridge.v0`. Unknown versions fail closed.
- **identifier** — Every ID is a string of 1–32 ASCII lowercase letters, digits or internal hyphens. The first character must be a letter. Adjacent hyphens are forbidden.
- **list** — Applications are an ordered array of 1–16 distinct IDs. Preserve the supplied order.

The bounds are provisional and have no hardware evidence. [Vectors](../cartridges/vectors.json) use a boolean acceptance result and the rule under test. They exercise decoded values only. Raw encoding, duplicate object keys and transport limits remain open.

## Limits and alternatives

IDs are symbolic. Consumers must never execute, install, fetch or resolve a path from this example. There are no permissions, credentials or user data. Treat input as untrusted. A single bundled archive could support offline distribution, but would require decisions about provenance, resource limits and dependencies. Keep packaging separate until those decisions are reviewed.

Changing these rules may invalidate experimental fixtures. A stable version needs a migration policy and behavior for missing applications. Validate the draft with the [host procedure](../docs/index.md) and gather feedback on the ordering and bounds.
