# Part 7 — CS2 catalog and economy UI

## Implemented

- Added a dedicated Weapon Collection view with search, category and rarity filters, keyboard-accessible item previews, and 60-item paging.
- The view reads the public CSGO-API skin dataset and uses each record's own Steam CDN image URL. Results are matched to case demo slots by exact weapon and finish names; mismatches do not reuse another weapon's image.
- The catalog uses browser HTTP caching and an IndexedDB copy (refresh window: 24 hours). Images are lazy-loaded. If an image fails, the tile changes to a category-specific fallback and the page records the failure count.
- Existing demo case contents now use real skin names where available. CR is the visible local virtual currency unit. Settings include a performance mode that suppresses animation and particle work.
- Catalog attribution and the distinction between Valve-owned images, open catalog data, demo values, and real market data are shown in the UI.

## Limits

The account, CR balance, transaction history, inventory, odds, drops, upgrades, and sale results remain local demo data. CSGO-API does not turn these into backend-authoritative operations. Current case art and case lists remain authored demo cases; their shown odds and prices are not official game data. Shared economy, transactions, backend fairness, admin controls, real case contents, and cross-device inventory need an authenticated backend/database and are not represented as complete here.

No end-to-end mobile/device or rendered performance benchmark was available. Automated checks cover HTML script parsing and the catalog/cache/image-fallback wiring.
