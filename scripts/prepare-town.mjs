import { cp } from "node:fs/promises";

// The builder verifies the pinned runtime byte-for-byte. Keep a single source
// in Git and copy only public runtime assets into the two static sites.
for (const target of ["agent", "hybrid"]) {
  await cp("vendor", target + "/vendor", { recursive: true });
  await cp("vendor/agentify-website/runtime", target + "/site/runtime", { recursive: true });
}
