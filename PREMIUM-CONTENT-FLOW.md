# Premium Content Protection — Flow Diagrams

Raw Mermaid source for the stakeholder briefing. Paste any block into
<https://mermaid.live> to render, then export as PNG or SVG for slides.

The rendered version of all of these is at the artifact link shared alongside this file.

---

## 1. BEFORE — the lock was only on the surface

The 30-second preview non-members saw was just a countdown running inside the app.
The full episode was always sitting behind it on a public link that needed no key.

```mermaid
flowchart TD
  U["Listener opens a<br/>premium episode"] --> Q{"Paying<br/>member?"}

  Q -->|"Yes"| T["App asks the server<br/>for a secure key"]
  T --> FAIL["Request failed — every time,<br/>since 1 August 2026"]
  FAIL -. "falls back silently —<br/>nobody could tell" .-> PUB

  Q -->|"No"| CNT["App starts a 30-second<br/>countdown (in the app only)"]
  CNT --> PUB

  PUB["PUBLIC link — no key needed"]
  PUB --> FULL["The FULL episode streams"]
  CNT -. "after 30s the app<br/>stops itself" .-> PAY["Paywall shown"]

  FULL --> RISK["Anyone with the link could play<br/>the whole premium episode free"]

  classDef bad fill:#3A1420,stroke:#FF7B7B,color:#FFE9E9,stroke-width:1.5px
  classDef warn fill:#3A2E12,stroke:#FFC14D,color:#FFF4DC,stroke-width:1.5px
  classDef norm fill:#241634,stroke:#6F5A8F,color:#F3EEFA
  class FAIL,RISK bad
  class PUB,FULL warn
  class U,Q,T,CNT,PAY norm
```

---

## 2. NOW — four routes, each checked properly

Membership is confirmed on the server before anything plays. Non-members get a
genuine 30-second clip — a separate short file, not the full episode with a timer on top.

```mermaid
flowchart TD
  START["Someone wants to play<br/>a premium episode"] --> WHERE{"Playing it<br/>where?"}

  WHERE -->|"In the app<br/>or on the website"| AUTH{"Signed in AND<br/>paying member?"}
  WHERE -->|"Chromecast"| CAST["Cast to TV"]
  WHERE -->|"Apple Podcasts /<br/>Pocket Casts"| FEED["Private feed link<br/>with a personal key"]

  AUTH -->|"Yes"| TOK["Server checks membership,<br/>then issues a secure key"]
  TOK --> SIGNED["SECURE link<br/>key valid 6 hours"]
  SIGNED --> PLAY["Full episode plays"]

  AUTH -->|"No"| PREV["PREVIEW link<br/>a real 30-second clip"]
  PREV --> JOIN["Plays 30 seconds,<br/>then invites them to join"]

  CAST --> TOK

  FEED --> CHK["Server matches the key to a person<br/>and re-checks membership<br/>on every single request"]
  CHK -->|"Still a member"| AUD["Secure audio link<br/>valid 1 hour"]
  AUD --> PLAY
  CHK -->|"Membership lapsed"| STOP["Refused straight away"]

  classDef good fill:#10301F,stroke:#5BE49B,color:#E6FFF2,stroke-width:1.5px
  classDef gold fill:#3A2E12,stroke:#F2C94C,color:#FFF4DC,stroke-width:1.5px
  classDef norm fill:#241634,stroke:#6F5A8F,color:#F3EEFA
  classDef stopc fill:#3A1420,stroke:#FF7B7B,color:#FFE9E9,stroke-width:1.5px
  class SIGNED,AUD,PLAY good
  class TOK,CHK gold
  class STOP stopc
  class START,WHERE,AUTH,CAST,FEED,PREV,JOIN norm
```

---

## 3. The three links every premium episode now has

The old public link is still live on purpose — it is the safety net until we can
see that members have actually updated their app.

```mermaid
flowchart LR
  EP["One premium<br/>episode"] --> A["SECURE link<br/>members only · needs a key"]
  EP --> B["PREVIEW link<br/>real 30-second clip · public"]
  EP --> C["OLD PUBLIC link<br/>still live · to be switched off"]

  A --> A1["Used in the app, the website,<br/>Chromecast and podcast apps"]
  B --> B1["Used for everyone who<br/>is not a paying member"]
  C --> C1["Kept as a safety net until<br/>members have updated"]

  classDef good fill:#10301F,stroke:#5BE49B,color:#E6FFF2,stroke-width:1.5px
  classDef gold fill:#3A2E12,stroke:#F2C94C,color:#FFF4DC,stroke-width:1.5px
  classDef warn fill:#3A2214,stroke:#FFA14D,color:#FFEEDC,stroke-width:1.5px
  classDef norm fill:#241634,stroke:#6F5A8F,color:#F3EEFA
  class A good
  class B gold
  class C warn
  class EP,A1,B1,C1 norm
```

---

## 4. Key lifetimes (TTL)

A "key" is a time-limited pass. When it expires a new one is requested automatically.

| Route | Key needed | Valid for | Why that length |
|---|---|---|---|
| App & website — paying member | Yes | **6 hours** | Comfortably longer than the longest episode (just under 2 hours), so playback never stops mid-episode. |
| Chromecast | Yes | **6 hours** | Same key as the app. *Open item:* the key is not renewed during a cast, so a session running past 6 hours would stop. |
| Apple Podcasts / Pocket Casts | Yes | **1 hour** | Only has to survive the moment the podcast app follows the link and starts downloading, so it is deliberately short. |
| 30-second preview | No | — | A separate short clip containing nothing paid. |
| Free episodes | No | — | Unchanged. Free content was never restricted. |

Source in code: `app/apps/api/supabase/functions/_shared/muxJwt.ts`
— `STREAM_TTL_SECONDS = 6 * 60 * 60`, `DOWNLOAD_TTL_SECONDS = 60 * 60`.

---

## 5. Optional: how the member podcast feed stays private

Useful if the CEO asks how podcast apps can play paid content when they cannot sign in.

```mermaid
sequenceDiagram
  autonumber
  participant M as Member
  participant App as PL Showet app
  participant S as Our server
  participant P as Apple Podcasts
  participant Mux as Audio host

  M->>App: "Add premium podcasts to my podcast app"
  App->>S: Ask for my personal feed link
  S-->>App: Private link containing a long random key
  M->>P: Pastes the link into Apple Podcasts

  loop Every time the podcast app refreshes
    P->>S: Fetch the feed using the key
    S->>S: Match key to person, check membership NOW
    alt Still a paying member
      S-->>P: Episode list
    else Membership lapsed
      S-->>P: Refused
    end
  end

  P->>S: Download an episode
  S->>S: Check membership again
  S-->>P: Redirect to a secure audio link (valid 1 hour)
  P->>Mux: Follow the link
  Mux-->>P: Audio file
```

**Two points worth making out loud:**

- Membership is re-checked on **every single request**, so a lapsed member stops
  working immediately — there is no window to wait out.
- If a member ever shares their private link, we rotate their key and the old
  link stops working at once. Only that one member is affected.

---

## Presenting notes

- Diagram 1 and 2 side by side is the whole story. If you only show two slides, show those.
- The strongest point is in section 5 of the stakeholder summary: both hidden faults
  were invisible and harmless *until* the old links were switched off — at which moment
  every paying member would have lost access at once. Finding them is the win.
- If asked "so is it fixed?": yes, the protection works and all 18 episodes are verified.
  The last step — retiring the old public links — is deliberately held back until we can
  see members have updated, because it cannot be undone.
