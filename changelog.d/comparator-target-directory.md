---
section: fixes
---

- **The comparator and CLI builds honor Cargo's target directory** (#927). The default comparator, native rules runner and CLI copy artifacts from the output directory Cargo resolves, including `CARGO_TARGET_DIR` and `build.target-dir` in Cargo configuration.
