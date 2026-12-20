# Part 4 implementation status

## Available in this client build

- VIP levels Bronze through Platinum use only local demo points. Membership status and change history are stored in the browser profile. No real payment is connected.
- Local case creator validates that item chances add up to exactly 100%, saves cases only on this device, and can simulate 100 outcomes without changing balance, inventory, or history.
- Statistics and economy views aggregate the profile's real local history and inventory. They do not claim to represent other users or a global economy.
- Profile export and restore are available under Settings. The downloaded JSON file is a manual local backup. Restore replaces the current local profile after confirmation.
- PWA manifest, icon, and a narrow static-shell service worker are present. PWA install requires serving this folder over HTTPS or localhost; `file://` launchers cannot register service workers.
- Keyboard search shortcut is Ctrl+K. Focus outlines and reduced-motion behavior are included.

## Requires a real shared backend before it can be enabled

Referral rewards, clans, tournament registration/results, marketplace, trading, chat, user-to-user notifications, global search, admin CMS/news, remote feature flags, external skin API, audit logs, admin economy reports, scheduled backups/recovery, accounts, RLS, consent history, and account deletion are not connected in this repository. Their menu routes explain the missing server dependency instead of fabricating data or permissions.

## Data recovery

Use Settings → Pobierz kopię before changing devices or clearing browser data. Keep the downloaded file outside the application folder. Import restores this browser's demo data only; it is not an off-site automated database backup.
