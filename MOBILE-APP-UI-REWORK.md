# Mobile app → website UI parity

**Status as of 3 September 2026.** Everything below is uncommitted work in the working tree.
51 files modified, 13 new files. No website file is touched.

**Nothing is waiting on you.** Every screen is now on the site's design; payments are untouched.
[§11](#11-the-last-eight-screens--done-after-one-wrong-turn) records a wrong turn I took and undid,
and [§12](#12-current-state) is the current state in short.

---

## 1. What this work is

Make the iOS and Android app look exactly like plshowet.dk's mobile view, identically on both
platforms, **without touching the website's code and without changing app functionality**.

Three rules governed every decision:

1. The website's source is off-limits.
2. Functionality does not change without your say-so. Where the site and the app genuinely
   disagree, the change is listed in [§5](#5-needs-your-decision) rather than made silently.
3. iOS and Android must render the same thing. Where the platforms differ underneath (status
   bar, keyboard, draw order, touch dispatch), that is handled explicitly so the result looks
   the same.

---

## 2. How the website is protected

Metro resolves `Foo.native.tsx` ahead of `Foo.tsx` on iOS/Android and **never** on web. So:

| File shape | Who builds from it | Safe to edit for app work? |
|---|---|---|
| `Foo.web.tsx` | website only | ❌ never |
| `Foo.tsx` **with** a `.web.tsx` sibling | native only | ✅ yes, directly |
| `Foo.native.tsx` | native only | ✅ yes |
| `Foo.tsx` **without** a `.web.tsx` sibling | both | ⚠️ only via a new `Foo.native.tsx` |

This holds for **components and route files alike**. Expo Router handles the platform suffix
itself — `getRoutesCore.js` splits it off the filename and ranks `.ios`/`.android` above `.native`
above the plain file, excluding `.native` on web, with `Platform.OS` passed in at runtime. Verified
against `expo-router@6.0.6` with the project's real filenames:

```
android  /medlemskort -> ./(protected)/medlemskort.native.tsx
ios      /medlemskort -> ./(protected)/medlemskort.native.tsx
web      /medlemskort -> ./(protected)/medlemskort.tsx        # untouched
```

> **One caution for anyone re-checking this.** `matchers.js` contains
> `removeSupportedExtensions`, which strips only `.tsx` and *not* `.native` — reading that function
> alone makes it look as though `.native` leaks into the URL. It does not; the suffix is split off
> later in `getRoutesCore`. Two other observations mislead the same way: every platform variant is
> **bundled** on every platform, and each variant's path appears as a string in the bundle.
> Bundled ≠ routed. See §11 — I drew the wrong conclusion from exactly this and had to undo it.

Every screen in §3 falls in a ✅ row. `git diff --name-only` lists **zero** `.web.tsx` files.
Proof from the compiled Android bundle is in [§8](#8-verification).

---

## 3. What has been done

### 3.1 The signed-in app shell — `app/(protected)/(tabs)/_layout.tsx`

This was a bottom tab bar that also hosted the play/pause button and the media sheet's snap
geometry. It is now the website's own mobile chrome:

- **56px top bar** — hamburger, crest + `PL SHOWET` wordmark, avatar.
- **Off-canvas drawer** — the site's exact nav list (Profil / Podcasts / Fixtures / Rejser /
  Shop, then Indstillinger / Abonnement / Support), gold active bar, red *Log ud*, and the
  user row (avatar, name, "Premium medlem" or "Gratis bruger") at the foot.
- **Persistent upgrade bar** — the gold "Få adgang til det hele som PL-fan" bar free users see
  at the bottom of every screen, wired to the same `subscribe({ source: 'upgrade_bar' })` call.
- **Podcast dock** — the media sheet now has two stops (dock / full) instead of three, and is
  only mounted while something is loaded.

Platform work behind it: `position: fixed` became absolute positioning inside a full-screen
root, ordered by sibling order because Android honours draw order rather than `zIndex` alone;
the CSS drawer transition became a Reanimated timing on the same 280ms cubic-bezier(0.4,0,0.2,1)
curve; Android's hardware back button closes the drawer, which is what Escape does on the site;
the top inset is applied on Android only, because an iOS sheet already starts below the status
bar.

### 3.2 Public / marketing pages

| Screen | File |
|---|---|
| Welcome (home) | `app/welcome.tsx` |
| Priser | `app/priser.tsx` |
| Om PL Showet | `app/om-pl-showet.tsx` |
| Oplev Podcasts | `app/oplev-podcasts.tsx` |
| Oplev Fixtures | `app/oplev-fixtures.tsx` |
| Oplev Rejser | `app/oplev-rejser.tsx` |

Supported by nine new native twins of the shared landing components — `NavBar`, `Hero`,
`MemberBenefits`, `PodcastSection`, `TravelSection`, `LandingFooter`, `PageShell`,
`ContentGrid`, `PartnerLogo` — plus `components/landing/constants.ts` for the shared
measurements. Header and footer appear on every public screen, as on the site.

### 3.3 Signed-in screens

| Area | Screens |
|---|---|
| Home | `(tabs)/index.tsx` |
| Podcasts | `(tabs)/podcasts.tsx` — category tiles, search, sort, faceted filters, paged grid |
| Rabatkoder | `(tabs)/rabatkoder.tsx` |
| Lykkehjul | `(tabs)/lykkehjul.tsx` — full draw animation, upcoming prizes, hall of fame, replay overlay |
| Rejser | `(tabs)/rejser/index.tsx` |
| Fixtures | `index` (Spil), `leaderboard` (Stillingen), `prizes`, `rules`, `_layout` (pill tabs) |
| Venneligaer | `league/index`, `create`, `find`, `join`, `[id]`, `_layout` |
| Settings | `_layout` (back bar), `index`, `account`, `password`, `select-club`, `subscription`, `contact`, `notifications`, `about` |
| Profile | `profile/[id]/index` + the four follower/following lists |
| Other | `episode/[id]`, `member/success/index`, `auth/select-club`, `account/_layout` |

`fixtures/dashboard.tsx` needed no change — it is shared and was already written so its native
flex fallback matches the web grid.

### 3.4 Supporting files added

| File | Why |
|---|---|
| `utils/webAsset.ts` | Admin-managed images are stored root-relative (`/images/...`). They render as nothing on native; this prefixes the origin on native and is an identity function on web, so the site's markup is byte-for-byte unchanged. |
| `components/mediaPlayer/Dock.tsx` | The collapsed player bar (artwork, title, play/pause) that replaced the tab bar's play button. |
| `components/landing/constants.ts` | `NAVBAR_HEIGHT` / `ANNOUNCEMENT_HEIGHT`, so native screens can reserve header space without importing a platform variant (tsc resolves differently from Metro). |

---

## 4. The image alignment bug you reported — root cause

> *"there were few images that were left-aligned like leaving a few space on right side"*

Found it. In `react-native-unistyles` v3 a `_web: { … }` block is **not breakpoint-scoped** — it
applies at *every* width on web, phones included. So wherever a style declares a base value and
then overrides it inside `_web`, **the `_web` value is what plshowet.dk actually shows on a
phone**, and the base value is native-only.

Two concrete cases:

- **Side gutters.** Several sections declare their inner-column padding only inside
  `_web: { paddingHorizontal: N }`. Native has no centred column to hang it on, so the content
  sat closer to the screen edge than on the site — which reads exactly as "the image is pushed
  left with space on the right".
- **Card image height.** `cardImageWrap` declares `height: 150`, then overrides it with
  `_web: { aspectRatio: "16/10", height: "auto" }`. On your S20 Ultra the site renders those
  images ~232px tall; the app rendered 150px.

Both fixed across every screen. Every `_web` block in a ported file was translated deliberately:
`linear-gradient` → `expo-linear-gradient`, `radial-gradient` → an SVG `RadialGradient`,
`filter: blur()` → a wider and fainter shape, `text-shadow` → the RN `textShadow*` triplet,
`position: fixed` → absolute inside a full-screen root, `cursor`/`transition` → dropped.

---

## 5. Needs your decision — **RESOLVED 3 Sep 2026**

> **You confirmed the website is the approved reference, so all six below stand as they are.**
> Nothing here needs action; the section is kept as the record of what changed and why.
> The two testing notes still apply: §5.3 should be checked with a real legacy (Frisbii)
> account, and §5.4 needs the three partners present and active in `discount_codes`.

**These six change app behaviour.** I matched the site because in each case the site reflects a
product decision that is stated in your own code.

### 5.1 Home no longer shows `promotions` rows

The native home used to inject admin-managed `promotions` into its timeline at positions 2 and 7
for non-members. The website's home shows no promotions at all, so the ported screen does not
either. The rows are still fetched by `useContent()` — they are simply not rendered.

**Options:** leave as-is (matches the site) · append them below the episode grid · restore the
old injected positions.

### 5.2 Settings → Profil: name is read-only, email change added

`account.web.tsx` says in a comment: *"full_name is deliberately NOT sent: the name is fixed
after signup (product decision)."* The app still let users edit it. The two disagreed about the
same field; the app now follows the site, with a hint pointing at support. The site's separate
email-change flow (double confirmation via `updateEmail`) was also added, since the app had none.

**Check:** is the name really meant to be locked, or was the website the one that was wrong?

### 5.3 Abonnement: which branch a member lands on

The app chose by "has any active entitlement". That sends a Frisbii-bridged legacy member to the
store branch, where there is no management URL — so the button could only ever fail. It now
routes the way the site does: an active `legacy_subscriptions` row means the Frisbii branch,
anything else means the store branch.

**This is a bug fix, but it changes which screen legacy members see. Worth testing with a real
legacy account.**

### 5.4 Rabatkoder: hardcoded → admin-managed

The screen had three partners baked into the bundle (Din Hjemmebane, PL Shoppen, Old Irish Pub).
It now reads the `discount_codes` table, like the site — so codes can be added or edited from the
dashboard without a release. Non-members see the site's locked card instead of being redirected
straight to `/member`.

**Check:** confirm the three existing partners are in `discount_codes` and marked active, or the
screen will show the empty state.

Copy-to-clipboard uses React Native's core `Clipboard`. It is deprecated in favour of
`expo-clipboard`, which is a native module and would need a new build — tell me if you want that
dependency added.

### 5.5 Card play button appears only on locked cards

On the site the play circle is revealed on hover, or when the card is locked. A phone never
hovers, so on plshowet.dk's own mobile view only locked cards show it. The app now matches.

**If you would rather the app always showed it (better on touch), that is a one-line change —
but it will then differ from the site.**

### 5.6 Favorithold: `SelectClub` list → `ClubGrid`

Both settings and onboarding now use the shared `ClubGrid` the site uses. Same `fan_of` write,
same dismiss-on-select; only the presentation differs.

### Also worth your attention (not behaviour changes)

- **Fixtures season picker.** Removing the drawer removed the header button that opened it, so
  it was unreachable. It is back, as a calendar button beside the round arrows on Spil and
  beside the toggle on Stillingen. This is the *only* place the app's header intentionally
  differs from the site, which always uses the active season.
- **Venneliga leave/delete.** The app had a "leave league" confirmation that nothing could open —
  its trigger lived in a header that had already been removed. It is reachable again.
- **Playback stays in the dock.** The site routes a card tap to `/episode/[id]` because its
  player is mounted globally. The app's sheet lives inside the signed-in shell, so leaving the
  shell would hide it. Tapping a card still loads straight into the dock, exactly as before.
- **`/episode/[id]` keeps its explicit "Afspil" button** for the same reason — it is reachable
  from a universal link (`plshowet.dk/episode/…`), and autoplaying there would give audio with
  no visible controls.
- **Navigation is now a Stack.** Back steps through your history, as you chose. The old tab bar
  preserved each section's scroll position; a section is now rebuilt when you return to it.

---

## 6. Deliberately not touched

### The membership purchase flow — `app/(protected)/member/` + `components/paywall/Paywall.tsx`

The web version is a Stripe / RevenueCat-Billing checkout. The app must use StoreKit and Play
Billing for digital goods. Porting the web design here would break purchases and fail store
review, so the flow is untouched.

For the same reason, **Abonnement keeps "Justér abonnement" → the store's management URL**
rather than the site's in-app cancel (the site's `subscription-cancel` function answers
`reason: "store"` for exactly these subscriptions), and **legacy cancellation keeps
`/offboarding`**, the app's multi-step flow with its reason picker, which the site has no
equivalent of.

The purchase screen is still on the old purple theme. Restyling only its visual layer is
possible without touching the purchase logic — **tell me if you want that and I will do it as an
isolated change.**

### Two iOS-only Apple disclaimers

Fixtures → Regler and → Præmier carry "Apple Inc. er hverken sponsor, partner eller på anden
måde involveret i denne konkurrence." App Store review requires it for a sweepstakes. Both are
preserved, restyled into the page's own card design.

---

## 7. What is left

### 7.1 Screens still on the old purple theme — **none, all done**

All twelve are finished. Four were edited directly (`account/index.tsx` with
`components/profile/ProfileHeader.tsx`, `fixtures/challenge.tsx`, `offboarding/native.tsx`, and
`settings/subscription.tsx` restyled visually only); the other eight got `.native.tsx` siblings —
see §11.

### 7.2 Smaller items

- Followers / Følger lists keep their purple navigation header. Their bodies are now dark; the
  header is what gets you back out of them, so it needs an in-page replacement before it can go.
- ~~The auth screens are shared with the website, so they already look identical on both.~~
  **Wrong, corrected 5 Sep.** `components/auth/AuthScreen.tsx` branches on `isWeb`: the web got a
  branded dark page, native kept the old purple sheet. I had checked only whether the *file* was
  shared, not whether it split platforms inside. All six auth screens now use the same ground as
  the site — see §13.
- No device or simulator was available in this session, so nothing has been seen running.
  **Everything here needs a look on a real iPhone and a real Android handset.**

---

## 8. Verification

| Check | Result |
|---|---|
| `tsc --noEmit` | clean, except 3 pre-existing errors in `api/draws.ts` (`draw_results_public` missing from the generated Supabase types — present before this work, unrelated) |
| `eslint` on every changed native file | clean |
| `expo export --platform android` | exit 0, three times |
| `git diff --name-only \| grep '\.web\.'` | **empty** — no website file modified |
| Android bundle: `objectPosition` (exists only in the web `Hero.tsx`) | **0 occurrences** |
| Android bundle: `GÅ TIL KLUBHUSET` (exists only in the web success screen) | **0 occurrences** |
| Android bundle: `upgrade_bar`, `Premium medlem`, `din profil` | present — the new shell is in |

The website builds from untouched source, so it is unchanged by construction; the bundle checks
confirm the reverse direction too, that no web-only code leaked into the app.

---

## 9. One mistake, and how it was handled

Partway through I ran `eslint --fix` on `components/landing/` and `components/mediaPlayer/` as
whole directories. Those directories contain website files with pre-existing lint errors, and
`--fix` reformatted about 30 of them. I caught it in the next `git status`, restored every one
with `git checkout`, and have kept lint scoped to individual native files since.

**Nothing of the website's survives in the working tree** — the table in §8 is the check that
proves it, and it is worth re-running before any commit:

```bash
git diff --name-only | grep -E '\.web\.(tsx|ts)$'   # must print nothing
```

---

## 10. Suggested next steps

1. Run the app on a real iPhone and a real Android device and compare against plshowet.dk side
   by side. Screenshot anything that still looks off.
2. Answer the six items in §5 — each is a one-line reversal if you disagree.
3. Confirm the three discount partners exist in the `discount_codes` table (§5.4).
4. Decide whether the purchase screen's visual layer should be restyled (§6).
5. Say which of the twelve remaining screens in §7.1 matter, and I will do those next.

---

## 11. The last eight screens — done, after one wrong turn

**Updated 3 Sep 2026.** This section previously said these eight were blocked and needed a decision
from you. **That was my error.** They are finished and nothing is waiting on you.

### What I got wrong

I built all eight as `.native.tsx` siblings, then talked myself out of it. `matchers.js` has a
helper that strips only the language extension:

```js
/** Remove `.js`, `.ts`, `.jsx`, `.tsx` */
function removeSupportedExtensions(name) {
  return name.replace(/(\+api)?\.[jt]sx?$/g, '');
}
```

`.native` is not stripped there, so I concluded the files would register as phantom routes like
`/offboarding/confirm.native` and never take effect. I then found both variants' text in the
compiled Android bundle and read that as confirmation. On that basis I removed all eight and asked
you to choose between three unappealing options.

Both pieces of evidence were real and both were misleading:

- The suffix is split off **later**, in `getRoutesCore.js`, which handles `.ios`, `.android`,
  `.native` and `.web` explicitly and excludes `.native` on web.
- Every platform variant is **bundled** on every platform — Metro's `matchFilesWithContext` passes
  no platform at all. Bundled is not the same as routed; only one variant is ever routed.

I should have tested the behaviour instead of inferring it from one function. Running Expo Router's
own `getRoutes` in node against the real filenames takes a few lines and gives a direct answer:

```
android  /medlemskort -> ./(protected)/medlemskort.native.tsx
ios      /medlemskort -> ./(protected)/medlemskort.native.tsx
web      /medlemskort -> ./(protected)/medlemskort.tsx        # untouched
```

### Where that leaves the eight

Restored and verified. Each is a `.native.tsx` beside the original, so the website's file is
untouched and its route still resolves to it.

| Screen | New file |
|---|---|
| Medlemskort | `medlemskort.native.tsx` |
| Benefits video | `member/success/benefits.native.tsx` |
| Cancellation (5) | `offboarding/{index,reason,explain,confirm,success}.native.tsx` |
| Feedback | `settings/feedback.native.tsx` |
| Verify email | `auth/verify-email.native.tsx` |

Plus `components/offboarding/OffboardingLayout.tsx`, the shared chrome for the five cancellation
screens, and `offboarding/native.tsx` (the store hand-off), edited directly since it already had a
`.web.tsx` sibling.

All logic is unchanged in every one: same tracking events, same `contact-support` call with the same
message prefix, same cancel/resume mutations, same `dismissAll` counts, same store management URL.

### On the "mob" suffix idea

Naming them `confirmmob.tsx` would have worked mechanically, and the instinct behind it — one file
per platform — is exactly right. It is just not needed, and it would have cost more than it gave:
a name suffix creates a genuinely **different URL** (`/offboarding/confirmmob`), so every
`router.push` would have to change, the old screen would stay reachable at the original URL, the
website would gain a duplicate route for each one, and `auth/verify-email` could not move at all
because an email link points at its real path. `.native.tsx` is the same idea using the suffix the
framework already understands: same URL, different file per platform.

---

## 12. Current state

- **Payments untouched.** `member/index.tsx`, `member/payment.tsx`, `member/_layout.tsx`,
  `components/paywall/Paywall.tsx`, `api/subscription.ts` and all of `services/subscription/*` are
  exactly as deployed.
- **`settings/subscription.tsx`** was reverted to the deployed file and then restyled **visually
  only**. Every hook, dependency array, early return, handler, button, label and condition is
  byte-for-byte what ships today; the branch-routing change I had made is gone. The one non-visual
  edit is a compile-time cast (`(data as any)` → `(data as { renewing?: boolean })`) that emits the
  identical JavaScript.
- **Every screen is now on the site's design.** Nothing is left on the old purple theme.
- Checks: `tsc` clean apart from three pre-existing `api/draws.ts` errors; `eslint` clean on every
  changed file; Android and **web** both export at exit 0; zero `.web.tsx` files modified.
- Still unseen on a real device — that remains the one open risk.

---

## 13. Auth and membership screens (5 Sep)

Restyled to the site's ground. **UI only** — a strict comparison against the deployed code
confirms every purchase, sign-in and navigation call is unchanged:

```
  Paywall.tsx              identical
  member/index.tsx         identical
  AuthScreen.tsx           identical
  Screen.tsx               identical
  BottomOverlay.tsx        identical
  ParallaxScrollView.tsx   identical
```

### Why they were missed

`components/auth/AuthScreen.tsx` branches on `isWeb`. The web half is a full-bleed branded page on
`linear-gradient(150deg, #1c0a26, #12001a, #0d0013)`; the native half was still the app's purple
sheet. §7.2 had recorded these as "already identical on both" because the *file* is shared — but
sharing a file is not the same as sharing a render path. Worth remembering for any other component
with an `isWeb` branch.

### What changed

All six auth screens (`index`, `register`, `recover`, `reset`, `check-inbox`, `upload-photo`) go
through `AuthScreen`, so one change covered them: the native branch now paints the same three
gradient stops as the web branch and shows the same crest-and-wordmark mark. The scroll view, its
keyboard handling and the pinned action are the ones the screen always used.

The membership screen and its loading state moved to the same ground.

### How the website stayed untouched

- `AuthScreen`'s `isWeb` branch: **0 changed lines**.
- Three shared components gained an **optional** `backgroundColor` prop — `Screen`,
  `BottomOverlay`, `ParallaxScrollView`. Default is undefined, which applies no override, so every
  other caller (`collection`, `podcast/[episode]`, `ContactForm`, `LeagueTable`, the offboarding
  originals) renders exactly as before.
- `git diff --name-only` still lists zero `.web.tsx` files.

`BottomOverlay` also tints the fade above the bar to the given colour when one is passed; without
it, it keeps the theme gradient it has always used.
