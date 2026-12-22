import { cp } from "node:fs/promises";

// The builder verifies the pinned runtime byte-for-byte. Keep a single source
// in Git and copy only public runtime assets into the public site.
await cp("vendor", "town/vendor", { recursive: true });
await cp("vendor/agentify-website/runtime", "town/site/runtime", { recursive: true });
