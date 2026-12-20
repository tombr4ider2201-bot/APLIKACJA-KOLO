# Part 6 — animation and interaction notes

## Implemented

- Case opening now chooses its local demo winner before starting the reel animation, then presents that same item after a timed ease-out spin. The reel has a subtle motion blur while moving and a brief rarity-colored stop effect.
- The result panel has a rarity treatment, limited particles, skin viewer controls, favorite toggle, demo sale, and reopen action. A drop is already placed in the local inventory before its animation; the result panel reflects that state.
- Upgrade now has input and target previews, a chance ring, target value and potential gain, a selected result before presentation, success/failure states, and a lock against repeated or conflicting case/sale actions.
- Level-up has a brief banner. Sound has a master toggle, a separate effects mute, volume control, and remains off by default. Volume zero is respected.
- Reduced-motion preference and the in-app animation switch suppress/reduce the effects.

## Limits

Case opening and upgrade are local demo logic, not server-authoritative results. The screen labels this clearly. Real backend fairness, shared inventory, and transaction verification still require the platform backend documented in `PART5-AUDIT.md`.

No visual 60 FPS/mobile benchmark was run in the current environment. Automated checks validate script parsing and guard/animation wiring, not rendered frame rate or pixel-level appearance.
