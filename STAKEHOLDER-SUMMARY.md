# PL Showet — What Has Been Done

**Prepared for the stakeholder and CEO meeting — 3 October 2026**

This document explains, in plain language, the work done on the PL Showet mobile app and the systems behind it: what was built, what was broken, what was fixed, and what still needs a decision from the company.

No technical knowledge is needed to read this.

---

## How to read this document

- **Section 1** is the one-page summary. If you only read one page, read that.
- **Sections 2–9** give the detail, grouped by topic.
- **Section 10** lists what is still open and needs a decision from the company.
- Technical words are explained the first time they appear.

---

## 1. The One-Page Summary

**The main job:** make the PL Showet phone app (iPhone and Android) look and work exactly like the website, plshowet.dk — without ever touching the website's own code, because real paying members use it every day.

**That job is done.** Alongside it, a number of serious problems were found and fixed — several of which were quietly costing the company members and money.

The headline items:

| What | Why it mattered |
|---|---|
| **Members were being locked out every morning** | An automatic nightly check was wrongly removing people's paid membership. Now stopped. |
| **Four members paid and got nothing** | A timing bug meant Apple took their money but our system never recorded the purchase. Found the cause, fixed it, restored the members. |
| **The live payment system was running old code** | A safer version had been written months earlier but was never actually switched on. Now deployed. |
| **Premium content was not actually protected** | Anyone with a link could play paid episodes for free. Now properly locked. |
| **The security on premium content had never worked** | Not since the day it was built. It failed silently, so nobody knew. Found and fixed. |
| **New features shipped** | Prize draw notifications, members-only podcast feed, public podcast player. |
| **App store work** | iOS build fixed and delivered to TestFlight; Google Play screenshots and promo video produced. |
| **Security review** | Several real risks found, including a customer-privacy issue. Listed for a company decision. |

**Still open:** a small number of security items, the final switch-off of the old unprotected content links, and some work that is finished but not yet saved into version control. These are all listed in Section 10.

---

## 2. Making the App Match the Website

### The requirement

The app had to look and behave exactly like the website on a phone — identical on iPhone and Android — and the website's code could never be changed, because it is live and serving paying members.

### The challenge

The app and the website are built from **the same set of files**. Changing a screen to look right in the app would normally also change the website. That was not acceptable.

### What was done

A system was set up where each app screen can have its **own private copy** that only phones use. The website keeps using the original file, untouched. This means:

- The website carries **zero risk** from any app change.
- The app can be made to match the website exactly.

Using this, the following were rebuilt for the app:

- The top navigation bar and the slide-out menu (replacing the app's old bottom tab bar)
- The podcast/video player, moved to a bar at the bottom of the screen
- The Fixtures prediction game screens
- The club selection screens
- The membership and sign-up screens
- The landing page for signed-out visitors
- The pricing page, travel page, and "about" page

### Visual bugs found and fixed along the way

| Problem | Why it happened | What was done |
|---|---|---|
| Headings cut off at the top **on iPhone only** | iPhone and Android handle tight line spacing differently. iPhone pushes the letters up and crops whatever goes above the box. | Added spacing that applies only on iPhone and does not move anything else on screen. Applied to every affected heading in the app. |
| Bold text on Android showed in the phone's plain default font instead of the brand font | An Android quirk: asking for "bold" on certain custom fonts makes it fall back to the system font. | Called the real bold font by name instead of asking the system to make it bold. |
| The app **crashed** when someone opened a broken or unknown link | The error page was written for a web browser, which does not exist inside a phone app. | Built a phone-safe version of that error page. |
| The app **crashed on Android** on one page | Android refuses to draw images above a certain size, and one website photo was far over the limit. | Changed how the app loads that image so Android shrinks it safely first. |
| Cards and images were the wrong size in the app compared with the website | A sizing rule that only applies on the website was not being carried across correctly. | Rebuilt those screens to match what the website actually shows on a phone. |

---

## 3. Real Member Problems — Found and Fixed

This section covers problems that affected real, named, paying customers.

### 3.1 "We're losing 10–20 members every morning"

**What was happening:** every morning around 5am, a group of paying members silently lost their membership access.

**The cause:** an automatic nightly job re-checked every member's payment status. If it received even one bad or slow reply from the payment system, it **immediately and permanently removed** that person's membership. No human review. No second attempt.

**What was done:** the "automatically remove access" half of that job was switched off. The safe half — automatically *restoring* access when a renewal comes through — was kept. The 7 members who had been wrongly downgraded were restored.

### 3.2 Four members paid but the app said they were not members

**What was happening:** four members emailed to say they had paid but the app did not recognise them. None of their payments appeared in RevenueCat (the service that tracks who is a paying subscriber).

**The cause:** a timing bug in the sign-in process. When someone signed in, the app unlocked itself for them **before** it had finished telling the payment system who they were. If a purchase happened in that split second, Apple charged the customer and activated the subscription on their phone — but our systems never recorded whose purchase it was.

**How this was proven, not guessed:** three of the four members were asked for their actual bank statements and Apple purchase history. All three showed genuine, dated Apple charges of 349 kr. Nearly two years of our own payment records were then checked to confirm those charges appeared nowhere in our system under any account — ruling out every other explanation before concluding.

**What was done:**
1. Fixed the sign-in bug, so the app now always finishes identifying the user before unlocking.
2. Restored access for the three confirmed members straight away.
3. Properly re-registered their real subscriptions in RevenueCat — not a manual one-off patch — so the normal automatic system now manages them, including knowing when they expire.
4. A fourth member (Klaes) has not yet sent his proof of payment. The same fix is ready to apply when he does.

### 3.3 A bigger problem found while investigating the above

**What was happening:** while chasing those four complaints, it emerged that the **live payment-update system on our server was running an old version of its code**.

**The cause:** a safer, rewritten version had already been written months earlier — specifically to prevent the kind of incident in August where 40+ paying members were locked out for two weeks. That safer version was sitting correctly in the codebase but had **never been switched on**. Every real payment event had been going through the older, riskier logic the whole time.

Worse, a safety feature that was supposed to record every payment decision — so problems are spotted in minutes rather than weeks — had **never once worked**, because the code that writes those records was also not live.

**What was done:** the correct code was deployed to the live server and verified with a real test payment event, including confirming the record-keeping now works. A member payment problem can now be diagnosed in minutes instead of the multi-day investigation this one required.

### 3.4 A missing football match in the prediction game

**What was happening:** the Leeds vs Newcastle match did not appear in the Fixtures game, so members could not predict it.

**The cause:** a flaw in the logic that decides which matches belong to which round.

**What was done:** the missing match was added, and the underlying logic fixed so it cannot silently happen again on future matchdays.

### 3.5 Android payments appearing to be auto-refunded

**What was happening:** a pattern suggesting Android purchases were being automatically refunded shortly after payment.

**The cause:** a permissions/configuration setting in the Google Play Console — not a bug in the app.

**What was done:** the configuration was identified and corrected in Google Play Console.

### 3.6 Closing a deceased member's account

**What was happening:** the company needed to close the account of a member who had passed away.

**The risk:** simply deleting the account could have left an active subscription still charging the family's card.

**What was done:** all active subscriptions were cancelled first and confirmed stopped, then both of his accounts were safely deleted.

---

## 4. Protecting Paid (Premium) Content

### The problem

Premium podcast episodes and videos were **not actually locked** to paying members. Anyone who found the right link could stream the full premium episode for free. The 30-second free preview that non-members saw was only a countdown in the app — it was not a real restriction. The full episode was always sitting behind it.

### What was built

Premium playback was rebuilt so that:

- **Paying members** get a secure, time-limited link that only works for them.
- **Everyone else** gets a genuine 30-second preview clip — a real, separate, short file, not the full episode with a timer on top.
- **Free episodes** are unchanged.

This was done for all **18 premium episodes**. Each one now has a secure link, a real 30-second preview, and audio prepared in the right format.

### A serious hidden bug found during this work

The "secure link" system had **never once worked since the day it was built** on 1 August 2026.

Every attempt to create a secure link had been failing. But the failure was **silent** — when it failed, the app quietly fell back to the old unprotected public link and played the episode anyway. Nobody noticed, because from the outside everything looked normal.

This mattered enormously: if the old public links had been switched off while this bug existed, **every paying member would have lost access to all premium content at the same moment.**

**What was done:** the cause was found (a mismatch in how the security key was formatted), fixed, and verified live — secure links are now created correctly and the content plays.

### A second blocker found before it could cause damage

A follow-up check found that for **5 premium video episodes**, the app was never even asking for a secure link. Because of a small inconsistency in the code, those episodes always used the unprotected public link instead.

Again, this was invisible — until the public links were switched off, at which point those 5 episodes would have broken for every member.

**What was done:** fixed in both the app and on the server, and verified live on three of the affected episodes.

### Final safety check

Before any of the old public links are switched off, all 18 premium episodes were checked one by one against the live system to confirm: the secure link exists and works, the preview exists and plays, the audio format is present, and the episode artwork will survive the change.

**All 18 passed.** The switch-off itself has deliberately **not** been done yet — see Section 10.

---

## 5. New Features Built

### Prize draw notifications

Members now get:
- A reminder **24 hours before** a weekly prize draw
- A **result notification** afterwards, with different wording for the winner than for everyone else

The 24-hour timing was chosen deliberately so that a member whose membership has lapsed still has time to rejoin and take part.

**A safeguard caught a serious mistake before it happened.** Six old, already-finished prize draws were sitting in the system without a "result already announced" marker. Switching the notifications on without handling those first would have announced an 11-day-old draw to **866 members** — repeatedly, once every five minutes. This was caught and prevented before anything was sent.

**Current status: built, tested, deployed — but deliberately switched off.** The reason is explained in Section 10.

### Members-only podcast feed

Paying members can now listen to premium podcasts in their own podcast app — Apple Podcasts, Pocket Casts and similar — instead of only inside the PL Showet app. The feed is private to each member and the links expire, so it cannot be shared.

This was tested end to end with temporary test accounts, which were deleted afterwards.

### Public podcast player in the app

Signed-out visitors can now browse and preview podcasts directly inside the app. Previously, tapping any episode just sent them to the sign-in screen.

This now matches the website: premium episodes play their 30-second preview and then invite the visitor to become a member.

### Admin dashboard improvements

Various improvements for staff managing customers, prizes and content.

---

## 6. Testing on Real Phones — Bugs Found and Fixed

After the rebuild, the app was installed on real iPhone and Android devices and tested. This found a further set of problems, all since fixed:

| Problem reported | What was done |
|---|---|
| The "become a member" button still appeared on the pricing page and the home screen | Removed. Membership is now purchased on the website only. |
| The PL Showet logo was missing from the top left | Restored. |
| The close (X) button overlapped the episode title in the player | Fixed. |
| **Play/pause did nothing** when the player was minimised to the bottom bar | Fixed — see below. This one took several attempts. |
| The loading screen still used the old purple colour scheme | Updated to the new theme. |
| The pop-up panel at the bottom of the screen still used the old theme | Updated. |
| The player for signed-out visitors looked completely different from the members' player | Rebuilt to match. |
| The "LOG IND" (sign in) button was the wrong width | Fixed to full width. |
| A developer-only "Purge" button was visible on screen | Removed entirely so it cannot appear in any version. |
| Episodes did not start playing automatically | Autoplay added. |

### The play/pause bug — worth noting

This was reported four separate times before it was actually fixed, and the first three attempts each fixed a *different* real defect without solving the reported problem.

The actual cause: an invisible image layer was sitting **on top of** the bottom player bar. It had been faded to completely transparent, so nobody could see it — but an invisible layer still catches taps. Every press on play/pause was being absorbed by something the user could not see.

The lesson recorded for future work: when a visible, correct-looking button does nothing, check what is layered on top of it **before** investigating the button itself.

---

## 7. The Systems Behind the App

This section groups the work by which external service it touches, for anyone who needs that view.

### Supabase (the database and server functions)

Supabase stores all member data and runs small server programs called "edge functions".

- **Payment handling code deployed.** The correct, safer version of the code that processes payment updates was put live (Section 3.3).
- **Premium content protection deployed.** The server function that issues secure playback links was fixed and redeployed twice — once for the key-format bug, once for the video episodes blocker.
- **New server functions built and deployed:** the members-only podcast feed, the single-episode feed, and the two prize-draw notification senders.
- **Database changes:** new fields added to store preview clips, preview length, and a marker for when an old public link is retired. New fields added to track which members have already been notified about a prize draw.
- **A scheduled job built** to send prize notifications — then deliberately removed again until the app update reaches members (Section 10).
- **A problem found:** one database setup file is broken in a way that stops the database being rebuilt from scratch. It does not affect the live system, but it makes testing changes harder than it should be. Fix identified, not yet applied.
- **A trap documented:** there are two folders that look like they hold the server functions, but only one is real. Using the wrong one breaks the next deployment. This caused a real incident and is now written down.

### RevenueCat (subscription tracking)

RevenueCat is the service that tracks who has paid and whether their subscription is still active.

- The nightly job that was wrongly removing memberships was corrected (Section 3.1).
- Three members' real Apple subscriptions were properly re-registered so the automatic system manages them correctly from now on (Section 3.2).
- The sign-in timing bug that caused purchases to go unrecorded was fixed (Section 3.2).
- A secret RevenueCat key was accidentally printed into a local log during this work. It never left the machine. The company decided rotation was not required. The cause is documented so it cannot happen again.

### Mux (video and audio hosting)

Mux stores and streams the podcast and video files.

- Confirmed by live testing that a 30-second preview clip **can** be created from an audio-only episode. Mux's own documentation does not say whether this is possible, so it had to be proven before the plan could go ahead.
- Created secure links and real 30-second preview clips for all 18 premium episodes.
- Prepared the audio format needed for the members-only podcast feed.
- Fixed two episodes whose podcast feed links were returning errors.
- Built an admin tool that retires an old public link safely — it refuses to act on any episode that is not fully ready, and runs in a "preview only" mode by default.

### Apple / App Store Connect

- **Fixed a build failure.** New iOS builds were failing to upload. The cause was an incorrectly configured file-exclusion list. iOS builds now complete and upload successfully.
- Delivered a working build to App Store Connect and set it up in TestFlight so stakeholders can test on their own phones.
- **Decision made and implemented:** buying a membership *inside* the app has been switched off. Membership is now purchased on the website only, in line with Apple's rules on in-app purchases.
- **Risk checked:** whether that decision could cause Apple to reject the app. Assessment: low but not zero, with a clear fallback if it is ever flagged.

### Google Play Console

- Corrected the configuration that was causing Android purchases to appear auto-refunded (Section 3.5).
- The app's store listing images and promotional video were produced — see Section 8.
- Note for planning: the key file needed to upload Android builds automatically is currently missing from the machine and must be regenerated from Play Console before automatic Android submission will work.

### App build and release setup (EAS)

- The app's version number was raised and new builds produced for testing.
- Confirmed how updates reach members: most changes can be sent directly to phones without a store review, but anything touching the app's core (such as the loading screen colour) needs a full new store release.
- Confirmed that uploading a build to Apple puts it in TestFlight for testing — it does **not** submit it for public release. That is a separate, deliberate step.

---

## 8. Google Play Store Listing Images (3 October 2026)

A complete set of Google Play store images and a promotional video were produced from the real app running on a real phone — not mock-ups.

**Seven store images**, each showing a real screen with a short Danish headline:

1. **Your membership card** — member number, favourite club, benefits
2. **Watch episodes, don't just hear them** — the video player, mid-episode
3. **Five shows, one clubhouse** — all five podcast series
4. **Every episode, whenever you want** — the audio player
5. **In the draw every week** — the weekly prize with its countdown
6. **+ 7. Guess the results, beat your friends** — the Fixtures game, shown across two images as one continuous phone

A **promotional video** was also produced, showing a member opening the app, browsing podcasts, playing an episode, and opening the Fixtures game.

Everything is reproducible: the process is saved as instruction files, so the whole set can be regenerated after any app change rather than being rebuilt by hand.

**Note on the App Store:** the equivalent iPhone images cannot be produced on this machine — Apple's tooling requires a Mac. They will need to be produced separately.

---

## 9. Security Review — Findings

A full read-through of the codebase found several real security gaps. These were found by careful reading, not by attacking the live system, so each should be confirmed against the live setup before action is taken.

**These are listed in priority order.**

| # | Finding | Why it matters |
|---|---|---|
| 1 | **Around 11,000 customer email addresses can currently be read by anyone, including people who are not logged in.** | For a Danish consumer app this is a genuine privacy and GDPR exposure, not just a technical issue. This is the most urgent item. |
| 2 | Any logged-in user can grant themselves "legacy member" status through a gap in a permissions rule. | Someone could give themselves a paid membership for free. |
| 3 | A sensitive master password for the database is written directly into the code in several places instead of being stored securely. | Anyone with access to the code has full database access. It also appears in the project's history, so changing it means changing it everywhere at once. |
| 4 | Most of the admin panel's internal tools only check that *someone* is logged into the admin system, not that they are an authorised admin. | A few key pages check properly; most do not. |
| 5 | Two server endpoints have no login check at all. | They can be called by anyone. |

The repository is private, which reduces the immediate exposure of items 3 and 5 — but items 1 and 2 are reachable from the public internet and do not depend on anyone seeing the code.

---

## 10. What Is Still Open

These need a decision or further work. Nothing here is a surprise; all of it is deliberate.

### Needs a company decision

1. **The customer email privacy issue** (Section 9, item 1). This is the one item worth treating as urgent.
2. **The other security items** in Section 9.
3. **When to switch off the old unprotected premium links.** Everything is ready and all 18 episodes have been verified. The recommendation is to wait until the new app and website are live **and** we can see that members have actually updated — not just that the update was released. This is a one-way change: once a link is retired it cannot be brought back, only replaced with a new one.

### Waiting on someone else

4. **Klaes**, the fourth member complaint, has not yet sent his proof of payment. The fix is ready to apply.

### Technical work queued

5. **Prize draw notifications are switched off on purpose.** The notification opens the prize wheel page when tapped — but members on the current store version (2.12.0, released June) do not have that page, and tapping would crash their app. *Receiving* the notification is harmless; tapping it is not. They can be switched on once version 2.13.0 is live **and** members have actually updated. When switching them on, the "already announced" markers must be refreshed first, or old draws will be announced again.
6. **The prize result notification has never actually run.** It behaves differently for the winner than for everyone else, and that path has not yet executed in the real world.
7. **Several days of completed work are not yet saved into version control.** The work is finished and has been built into test versions, but it exists only on the development machine. This is a real risk of loss and should be resolved soon.
8. **A broken database setup file** stops the database being rebuilt from scratch for testing. The fix is identified.
9. **Two known app issues** in the current test build: in the signed-out player the video sits at the top of the screen instead of the middle, and it does not start playing automatically. Both are fixed in the code; they need a new build.
10. **Apple App Store images** still need to be produced on a Mac (Section 8).

---

## 11. Summary in One Paragraph

The PL Showet app has been rebuilt so that it matches the website exactly on both iPhone and Android, without any risk to the live website. Along the way, several problems were found that were actively costing the company members and money — people losing access every morning, people paying and getting nothing, and a payment system running outdated code. All of those are fixed. Premium content, which was never actually protected despite appearing to be, is now genuinely locked to paying members — and two separate hidden faults were found and fixed during that work, either of which would have broken playback for every paying member at once if the old links had been switched off first. New features were shipped, the app was tested on real devices and the resulting bugs fixed, and the Google Play store listing is ready. What remains is a short list of security decisions for the company, and the final switch-off of the old content links once we can see that members have updated.

---

## A note on this document's sources

This summary is assembled from the project's working records: the detailed technical notes kept throughout the engagement, the project's version-control history, and the earlier, shorter `PROJECT-WORK-SUMMARY.md` (which this document replaces and expands).

The detailed records are strongest from **early September 2026 onward**, which is when the structured note-keeping began. Work from earlier in the engagement is included here where it is documented, but the day-by-day detail for that earlier period is lighter. If the meeting needs that earlier period covered in the same depth, it is worth adding from your own records before presenting.
