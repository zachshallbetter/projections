---
section: fixes
---

- **The comparator and CLI builds honor `CARGO_TARGET_DIR`** (#927). Both scripts read Cargo’s output from the configured directory before copying it to the usual artifact path.
