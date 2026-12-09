---
section: renderers
---

- **The dependency-injection renderer groups a large comparison by module, folding what is unchanged** (#PR). Above 150 registrations, each module that holds a change is drawn in a frame with its changed registrations, the ones they link to and one card folding the rest; a module with nothing near a change folds into a single card, which opens in place. A registration's module is its NestJS module, or its implementation's .NET assembly or Java package. A comparison whose changes would still need more than 150 cards is drawn whole, capped at 400, as before.
