# Campus chapters: Hyderabad and Madurai

**Status:** Draft for review. Nothing in this plan has started. Every college and group named below is one to approach, not a partner.
**Date:** 25 December 2026
**Proposed owners (confirm in Linear):** Supriya Padmashini K (community, Dev Spaces), Preethi (Yazhi Academy, Open Sangam), Vijayakumar V (Yazhi Media: channels and calendar), Valavan K (engineering and editorial gate).
**Builds on:** [`BUILDERS-PROGRAM.md`](BUILDERS-PROGRAM.md) (language circles, `/hub`) and [`PROPOSAL-YAZHI-DEV-V3.md`](PROPOSAL-YAZHI-DEV-V3.md).

> Tamil, Telugu and Urdu copy for chapter posters, posts and pages is a draft until a native speaker reviews it.

---

## 1. Why students, and why these two cities

Students have time, a reason to build a portfolio, and an exam-free week each term. Free software gives them real work that anyone can see. Building for their own language gives them a reason to choose Yazhi over a foreign API.

| | **Hyderabad** | **Madurai** |
|---|---|---|
| Languages | Telugu first, Urdu (Dakhni) second | Tamil |
| What it brings | A large engineering-student population and an existing free-software culture | The Tamil heartland and the traditional home of the Sangam; closest to Open Sangam's work |
| First project fit | Telugu bubbles on `/hub` (no Telugu bubble exists yet) | Open Sangam corpus work, Tamil bubbles, Adhan tokenizer evaluation |
| Places to approach (verify first) | IIIT Hyderabad (Indic-language research groups), University of Hyderabad, Osmania University, JNTU Hyderabad; free-software groups such as Swecha | Thiagarajar College of Engineering, Madurai Kamaraj University, The American College; Tamil departments as well as computer science |

The two cities run the same programme, so each one tests the other. Hyderabad proves the model works outside Tamil. Madurai proves it works on Tamil's deepest material.

## 2. What a chapter is

A chapter is a student group at one college that builds free software and sovereign technology for an Indian language on Yazhi infrastructure.

- **Members:** students aged 18 or older. Builder accounts are 18+ (Aram rule 4). No school students, and no work aimed at children outside the Yazh family flow.
- **Leads:** two student leads, so the chapter does not depend on one person.
- **Faculty contact:** a faculty member who can book rooms and give credit where a college allows it.
- **Language steward:** a native speaker who reviews the language's copy. It can be a student, a faculty member or a community volunteer.
- **Mentor:** a Yazhi mentor who joins a call every two weeks.

A chapter does not need permission to start. It needs a Code of Conduct sign-off (`CODE_OF_CONDUCT.md`) and a channel on Discord.

## 3. What chapters build (choose by skill level)

| Track | First task | Where the work lands |
|---|---|---|
| **Bubbles** | Write and publish a `yazhi.bubble/v1` manifest for the chapter's language | `/hub`, after review |
| **Corpus** | Check and annotate lines of classical or modern text | `open-sangam` (Madurai first) |
| **Model** | Run the Adhan tokenizer benchmark on the chapter's language and report the numbers | `adhan` |
| **Keyboard and input** | Test Illakiya and file issues | `illakiya` |
| **Site and UI** | Pick a good first issue | `yazhi-dev` |

Every task ends in something public that is reviewed: a merged PR or a listed bubble. The chapter's record is that list, not attendance.

## 4. Term plan (one semester, about 12 weeks)

| Weeks | Hyderabad | Madurai |
|---|---|---|
| 1–2 | Find leads, a faculty contact and a Telugu steward. Approach 2–3 colleges and one free-software group. | Find leads, a faculty contact and a Tamil steward. Approach 2–3 colleges, including a Tamil department. |
| 3 | **Launch evening:** a 3-hour build session. Everyone leaves with a Circle account and a bubble submitted for review. | **Launch evening:** same format. Half the room builds bubbles; half starts on corpus lines. |
| 4–6 | Reviews within 72 hours. One post per listed bubble, naming the builder if they agree. | Same, plus the first corpus PR. |
| 7 | **Joint online session:** Hyderabad and Madurai chapters present to each other. | |
| 8–10 | Weekend build sprint: "ten Telugu bubbles". | Weekend build sprint: corpus lines, or the tokenizer report. |
| 11–12 | Demo day. Write up what worked. Hand over to next term's leads. | Same. |

Avoid exam weeks. Each college's calendar sets the real dates.

## 5. Recognition (no cash in the first term)

- Name the contributor on every listed bubble and merged PR (with consent).
- A certificate from Yazhi Academy per term, listing reviewed work only.
- A path for the strongest builders into the Yazhi Academy forward-deployed-engineer cohort.
- Chapter leads get a monthly call with the founding team.

## 6. How we post about it (content plan)

**Post the work, not the pitch.** Every post links to something a person can open, run or fix: a bubble on `/hub`, a good first issue, a recorded build session. Keep the tone restrained. Report numbers; don't boast. Never call something launched before Linear says it is.

| Theme | Tiṇai | Examples |
|---|---|---|
| Build in public | Mullai (community) | Bubble of the week, a student builder profile, a 20-minute recorded build |
| Hard engineering | Pālai (infra) | Tokenizer numbers per language; how data stays in India; on-device runs |
| First releases | Kuṟiñci (launches) | "The first Telugu bubble is live", a chapter launch |
| Language and culture | Neytal | Why a language needs its own tokenizer; a Sangam line, used sparingly |

**Weekly rhythm:** one main piece of content each week, cut into 4–5 shorter posts.
- **Mon:** reply to every open external PR.
- **Wed:** bubble of the week.
- **Fri:** the build session or the engineering post.

**Where to post:**
- GitHub (READMEs and good-first-issue lists), X, LinkedIn and Discord.
- r/developersIndia, and FOSS United meetups.
- Telugu and Tamil tech YouTube and WhatsApp groups, written natively in each language.
- College club channels, run by the chapter leads.

**Posting rules:**
- A native speaker reviews every Tamil, Telugu and Urdu line before it is posted.
- No caste content, in any language.
- No photos of students without their consent.
- Saffron only on government material. Gold only on Ink. Cobalt and Cream by default.
- No foreign ad-tracking pixels. Use UTM tags and our own server logs.

## 7. How we know it works (proposed targets; there is no baseline)

| Measure | Target per city, first term |
|---|---|
| Chapters launched | 2 |
| Students with at least one reviewed contribution | 30 |
| Bubbles listed on `/hub` in the city's language | 10 |
| Median days from submission to first review | ≤ 3 |
| Leads who hand over to a successor | 2 of 2 |

## 8. Risks

| Risk | Mitigation |
|---|---|
| The review queue backs up and students lose interest (it has happened before; see the PR triage of 2026-11-09) | Name reviewers before launch evening. Cap each sprint at the number of reviews we can give. |
| A chapter depends on one enthusiastic lead | Two leads, plus a handover in weeks 11–12 |
| Copy in a language has no reviewer | No posts in that language until a steward exists |
| Student data | Collect name and email only, for the Circle account. Keep a DPDP Act 2023 data notice on the sign-up page. |
| Colleges expect a paid partnership | First term is volunteer and certificate-based. Say so in the first email. |

## 9. Open decisions

1. Which two colleges per city to approach first.
2. Who reviews bubbles and corpus PRs during the launch weeks (names, not roles).
3. The chapter name. Let the students choose it.
4. Whether chapters get a small yazhi-api quota for running bubbles (same question as v3 §11.5).
5. Whether Urdu starts in Hyderabad in term one, or waits for a steward.
