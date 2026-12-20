# Owner Dashboard Setup

The private owner dashboard is available at:

`https://rz0vnportfolio.vercel.app/admin`

## 1. Add the owner Discord ID in Vercel

The dashboard reuses the existing Discord sign-in, but only the Discord account whose ID matches `OWNER_DISCORD_ID` can manage the portfolio.

1. Open Discord and enable Developer Mode in **User Settings → Advanced**.
2. Open your own Discord profile, right-click your profile/name, and choose **Copy User ID**.
3. Open your Vercel project → **Settings → Environment Variables**.
4. Add:
   - Name: `OWNER_DISCORD_ID`
   - Value: your copied Discord user ID
   - Environment: **Production** (and Preview if you want to test dashboard previews)
5. Save the variable and redeploy the project.

Do not share your Discord ID publicly if you prefer to keep it private. Never share `DISCORD_CLIENT_SECRET`, `SESSION_SECRET`, or `DATABASE_URL`.

## 2. Sign in

1. Visit `/admin` on your portfolio.
2. Select **Sign in with Discord**.
3. Authorize the same Discord account whose ID you added as `OWNER_DISCORD_ID`.
4. The OAuth callback returns you to the dashboard.

If you sign in with a different Discord account, access is denied. The public vouch sign-in continues to work independently.

## 3. Vouch moderation

- **Hide vouch** removes it from the public vouch feed but keeps it in the database for owner review.
- **Restore vouch** makes a hidden vouch public again.
- **Delete permanently** removes the vouch row and cannot be undone.

The public API continues to return only username, avatar URL, message, and date. Private Discord IDs and moderation state are only returned by the owner-protected API.

## 4. Database migration

The API applies the `is_visible` column migration automatically and idempotently. The matching SQL migration is also included in `schema.sql` for reference.

## Current dashboard scope

The dashboard includes owner-only authentication, overview counts, vouch moderation, experience editing, and profile/availability controls. Existing public portfolio work entries and image paths are preserved by the initial database seed.


## Phase 2 — Experience editor

The owner dashboard now includes an Experience editor.

- Add a new Current Work or Past Work entry.
- Edit the title, category, organization link, description, period, role, image path, and display order.
- Delete an entry from the public portfolio.
- Existing work entries are copied into the database the first time the experience API is used. The one-time migration marker prevents deleted entries from being re-seeded.
- The public portfolio loads these records dynamically. If the database feed is unavailable, the original static HTML cards remain as a fallback.
- Existing image files and their paths are carried forward. To replace an image, upload the new file to the repository using your normal GitHub workflow, then enter its site-relative path in the dashboard (for example `/images/new-project.webp`). Direct browser file uploads are not part of this phase.

## Phase 3 — Profile, availability, and announcements

The dashboard now includes a Profile & announcements section.

- Change the availability state and the label shown in the homepage hero.
- Edit the hero introduction and the lead sentence in the About section.
- Publish or hide a short public announcement above the homepage.
- Announcements are plain text and limited to 500 characters. They are hidden when the announcement toggle is off; the saved text is retained.
- The settings are stored in the Neon database and served through a public read-only endpoint. Only the owner-authorized Discord session can update them.
- The existing profile image, Ado-inspired artwork, music player, experience entries, and project images are not changed by these controls.

The settings table is created automatically by the API. The matching table definition is also included in `schema.sql`.

## Phase 4 — Preview reliability fixes

- Corrected the public homepage markup for the announcement banner so it is normal HTML rather than escaped newline characters.
- Connected the dashboard's editable hero introduction to its own text element while preserving the bold portfolio name.
- Updated the default hero introduction and added a narrowly scoped data migration that only replaces the original untouched seed sentence. Any customized introduction is preserved.
- Confirmed the shared Ado theme already includes keyboard focus styling and reduced-motion support; those existing accessibility protections are retained.


## Phase 5 — Project case studies

- Each Current/Past Work entry can now include an optional project overview, personal responsibilities, and outcomes or lessons learned.
- Visitors see an expandable “Explore case study” section only when at least one of those fields has content.
- Case study text is rendered as plain text (not HTML) and is limited to 2,000 characters per field.
- Existing entries and image paths are preserved; the new fields default to blank. No project achievements, metrics, or results are invented.
- The database API applies additive, idempotent column migrations automatically. The matching migration is included in `schema.sql`.
- Do not publish private, confidential, or client-restricted project information.


## Phase 6 — Privacy-conscious visitor insights

- The public homepage sends aggregate page-view events and one section-view event per tracked section per page load.
- Tracked sections: About, Expertise, Current/Past Work, Music, Vouches, and Contact.
- The database stores only daily totals by event and section. It does not store IP addresses, user agents, cookies, visitor IDs, or unique-visitor profiles.
- The private dashboard shows today's page views, the rolling seven-day total, section totals, and daily totals through the existing owner overview function (to stay within Vercel Hobby's serverless-function limit).
- Counts are approximate: automated traffic and repeated visits may increase totals. This is not a unique-visitor or conversion analytics product.
- The public event endpoint accepts only a small allowlist of event and section names and requires a same-origin request. It should not be treated as abuse-proof or as a source of audited traffic metrics.
- Analytics failures do not interrupt the portfolio. The aggregate table is created automatically and is also documented in `schema.sql`.


## Phase 7 — Mobile experience and performance polish

- Added a preload hint for the existing hero artwork and asynchronous decoding for non-hero images.
- Improved the mobile menu with Escape-to-close, outside-click dismissal, focus return, and consistent expanded-state updates.
- Increased mobile navigation and control tap targets and added additional layout safeguards for very narrow screens.
- Reduced hover-only transforms on touch devices to avoid awkward touch interactions.
- Preserved the existing Ado-inspired visual theme, work images, and portfolio content.
- This phase does not introduce new analytics, cookies, visitor identifiers, or external tracking.

## Phase 8 — Security and reliability safeguards

- Added baseline response headers: MIME sniffing protection, clickjacking protection, a strict referrer policy, disabled unused camera/microphone/location permissions, and HTTPS transport security.
- Session cookies are marked Secure in Vercel environments. Session validation rejects oversized, expired, malformed, or unexpected identity payloads.
- Discord OAuth state comparison now uses a timing-safe comparison.
- Vouch input is normalized and rejects control characters as well as content outside the existing 5–500 character limit. The existing one-vouch-per-Discord-account database constraint remains the duplicate-submission safeguard.
- The analytics endpoint now returns a normal JSON success response rather than a body with HTTP 204.
- The Privacy Policy now describes the daily aggregate page-view and section-view analytics. It clarifies that the analytics table does not store visitor IDs, analytics cookies, IP addresses, or browser fingerprints; hosting providers may still process technical logs as described.
- These changes do not add a new serverless function.

### Database backup and recovery checklist

1. Keep production and Preview databases separate. Never point a Preview deployment at the production DATABASE_URL.
2. In the Neon project dashboard, review the backup, restore-point, and retention features available on the account's current plan.
3. Before a schema change or major release, create a database backup/export using the provider's supported method. Keep exports encrypted and outside the Git repository.
4. Periodically test restoring a backup into a separate, non-production database. A backup is only useful if it can be restored.
5. Do not paste database URLs, OAuth secrets, session secrets, or backup contents into chat, issues, or commits.
6. If a credential may have been exposed, rotate it in the provider dashboard and update the matching Vercel environment variable. Rotating SESSION_SECRET invalidates existing login sessions, so visitors and the owner will need to sign in again.

### Remaining operational limits

- Same-origin checks, Discord OAuth, owner-ID checks, and the database's unique Discord ID constraint provide application-level safeguards; they are not a substitute for platform-level abuse protection or professional security testing.
- Analytics counts are aggregate and approximate. A same-origin request can still be automated; do not treat these counts as verified unique visitors.
- The deployment preview should be tested with Preview-only OAuth settings and a separate Neon database before merging.


## Phase 9 — Pre-launch verification and release gate

### Automated checks

Run the repository's built-in security-helper tests with:

```bash
npm test
```

The tests cover signed session creation and validation, tampered and oversized session tokens, constant-time comparison behavior, and strict same-origin checks. They do not replace end-to-end tests against Discord and Neon.

### Preview environment isolation — configured and tested

The `feature/owner-dashboard` Preview deployment has a branch-scoped `DATABASE_URL` override pointing to the separate Neon `rz0vn-preview` branch. That Neon branch was created as **Schema only**, not from Production's current data. Preview database writes and smoke tests therefore use the isolated Preview database, not the Production database.

Do not remove or replace this branch-scoped override. Keep the Production `DATABASE_URL` unchanged. Before merging, independently verify in Vercel that the Production `DATABASE_URL` still points to the intended Production Neon database; never paste or expose the connection string in tickets, chat, or screenshots.

The Preview branch also has branch-scoped `APP_ORIGIN`, `DISCORD_REDIRECT_URI`, and `SESSION_SECRET` values. The obsolete Preview-only `DISCORD_REDIRECT_URL` variable was removed; use only the correctly spelled `DISCORD_REDIRECT_URI`.

For reference, the `feature/owner-dashboard` Preview configuration is:

- `APP_ORIGIN`: `https://rz0vnportfolio-git-feature-owner-dashboard-rz0vn-portfolio.vercel.app`
- `DISCORD_REDIRECT_URI`: `https://rz0vnportfolio-git-feature-owner-dashboard-rz0vn-portfolio.vercel.app/api/auth/discord/callback`
- `DATABASE_URL`: connection string for a separate Neon Preview branch/database only
- `SESSION_SECRET`: a Preview-only random secret (at least 32 characters)
- `OWNER_DISCORD_ID`: the owner's Discord user ID

Add the exact Preview callback URL to the Discord application's OAuth2 Redirects list. Keep the existing Production `APP_ORIGIN`, `DISCORD_REDIRECT_URI`, `DATABASE_URL`, and `SESSION_SECRET` values unchanged. Do not copy production database credentials into Preview.

### Manual Preview smoke-test checklist and results

The following runtime checks were completed by the site owner on the isolated Preview deployment:

- [x] Preview homepage and Ado-inspired design load; existing work entries/images and music player render.
- [x] Terms of Service, Privacy Policy, and Disclaimer routes load.
- [x] Public vouch display contains only username, avatar, vouch text, and date.
- [x] Discord sign-in works; the vouch form is editable and requires consent.
- [x] A non-owner Discord account is denied access to `/admin`.
- [x] Owner can create a disposable Preview vouch, hide it, restore it, and permanently delete it.
- [x] Owner can edit an experience entry, create a disposable entry, and delete it; public changes were verified.
- [x] Profile/availability settings and announcement publish/disable actions work and update the public Preview.
- [x] Aggregate analytics loads and records activity.
- [x] Mobile navigation, work/vouch sections, footer/legal links, music player, and mobile vouch-form containment were tested.
- [x] Legal contact links display correctly.

Additional checks not explicitly confirmed in the recorded smoke test should still be performed if relevant before release, including experience reordering, keyboard Escape/focus behavior, reduced-motion preferences, and a final Vercel function-log review.

### Release decision

A Vercel `READY` build confirms deployment/build completion only. It does not prove Discord OAuth, Neon connectivity, owner authorization, migrations, or database-backed dashboard features work at runtime. The isolated Preview smoke tests listed above have passed. Keep this PR in draft until the owner completes the final Production database configuration check and any remaining review items. Merge to `main` and production release remain owner-approved steps.
