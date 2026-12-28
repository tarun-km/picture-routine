# Picture Routine

> A free, offline picture-and-voice routine and step-by-step task player in Indian languages, for people who need visual schedules.

Part of the **[Open-Source Arena](https://github.com/tarun-km/opensource-arena)**: free, open-source tools that help disabled people live independently. Read [why this exists](ABOUT.md).

Status: **Build**: a real gap remains, and this project designs and builds the answer.

## Run the MVP

You need [Node.js](https://nodejs.org) 20.10 or newer. There is nothing to install.

```powershell
git clone -b mvp-v1 https://github.com/tarun-km/picture-routine.git
cd picture-routine
npm start            # then open http://127.0.0.1:8420/
npm test             # tests of the day logic, texts and plan files
npm run check:browser   # drives the app in Chrome and remakes the screenshots
```

If port 8420 is busy: `npm start 8421`. To see another time of day, add it to the address: `http://127.0.0.1:8420/?at=16:05`.

It opens with an example day. **Set up** (top right) is the caregiver's side.

| Today | When the plan changes | One step at a time |
|---|---|---|
| ![Today screen: Make tea is now, with a ring showing the time left](docs/screenshots/today.png) | ![Change card: the walk is crossed out and a game at home is shown instead, because it is raining](docs/screenshots/change.png) | ![Step 4 of 5: wait for it to cool, with a five-minute timer](docs/screenshots/step.png) |

| Edit an activity | Change one day | Ready-made activities |
|---|---|---|
| ![Editor with name, time, days and steps](docs/screenshots/edit.png) | ![Form: which day, what is different, why](docs/screenshots/change-form.png) | ![Grid of ready-made activities](docs/screenshots/add.png) |

| Tamil | Hindi, largest text | Settings |
|---|---|---|
| ![Today screen in Tamil](docs/screenshots/today-tamil.png) | ![Today screen in Hindi with the largest text](docs/screenshots/today-hindi-largest.png) | ![Settings for language, text size and voice](docs/screenshots/settings.png) |

![Today screen on a tablet or computer](docs/screenshots/today-wide.png)
![The caregiver's plan screen](docs/screenshots/plan.png)
![Picture plan for printing](docs/screenshots/print.png)

### What works

- Now, Next, Later and Earlier, with a five-minute warning while the app is open. Ticks start fresh each day
- Step cards with picture, voice, optional timer, Done and Back; closing the app does not lose the place
- Changes for today or tomorrow (not today, new time, something else instead) with a reason, shown until the person taps OK
- Running late: moves the rest of the day
- Caregiver editor: 13 ready-made activities, own photos, recorded voice, days of the week
- Send the plan as a file and open it on another phone; print a picture plan
- Six languages, three text sizes, and it opens with no internet after the first visit
- Everything stays on the phone. A file leaves it only when you press Send

### What is mock or draft

- The example day is invented
- **Hindi, Tamil, Telugu, Bengali and Marathi texts are DRAFT.** They were written by AI and no native speaker has checked them. All texts are in [src/strings.js](src/strings.js), one row each, so they are easy to correct
- The routines are DRAFT too. No occupational therapist or special educator has reviewed the steps
- The pictures are simple drawings made for this project, not a tested symbol set such as ARASAAC

### What is not built yet

- Android app, and reminders when the app is closed or the phone is locked. **Do not use this for medicines or emergencies**
- Live updates from the caregiver's phone: the plan is sent as a file by hand, and opening one replaces the plan. One-day changes are not in the file
- ARASAAC symbols, Piper voices, a first-then board, QR sharing. PDF is only through the print window's "Save as PDF"
- A lock on the caregiver side: it has a warning page, not a password

### What is not tested

- Nobody with a disability, and no family, has used it
- Only desktop Chrome has been tried, at phone sizes. Not a real phone, a screen reader or a printer
- Voices: the app uses only voices stored on the phone, and we have not listened to any. If there is none for the language it says so, and you can record your own

How we got here: [the problem](docs/mvp/01-problem.md), [what exists](docs/mvp/02-landscape.md), [what we chose](docs/mvp/03-solution.md).
The look follows the calm cards of the [Luna](https://rondesignlab.com/cases/luna-mobile-app-smart-ring-health-tracking-ui) and
[Veri](https://rondesignlab.com/cases/veri-healthcare-cgm-tracker-app) case studies; no images or fonts were copied.

## At a glance

| Metric | Value |
|---|---|
| Problems solved | 6 |
| Highest priority | 75/125 |
| Average severity / reach / feasibility | 3.2 / 4.3 / 4.8 (out of 5) |
| How well existing tools cover it | 2.8/5 on average (lower = bigger gap) |
| People it serves | Dementia, Autism, Intellectual disability |
| India-specific problems | 0 of 6 |
| Estimated effort for v1 | M (1-3 months) |
| Problems backed by published sources | 1 of 6 (2 citations) |

## Who it is for

A 24-year-old autistic man with ID in Chennai whose mother sets his morning, hygiene and chore routines; or a school-age child with a special educator; mid-range Android phone or shared tablet

## The one job it must do flawlessly

Show what is happening now and next as pictures with a voice and timer, and let the person tick off steps

## Version 1

- Visual schedule (now/next/later) with photos, ARASAAC symbols and recorded voice
- Step-by-step task cards (brushing, bathing, making tea) with optional timer
- Gentle change alert: mark a block 'changed' with a picture explanation
- Caregiver editor on their phone, pushing to the user's device
- Printable PDF version of the schedule
- Hindi, Tamil, Telugu, Bengali, Marathi UI and voice prompts

**Also proposed for related problems** (candidates for later versions):

- Pictures plus voice for steps, using the caregiver's own photos or ARASAAC/Open Symbols pictures
- First-then board and timer
- Offline editing; Indic voice prompts
- Reusable templates for school, bath, meal and travel
- Share a schedule via QR or link to teachers or therapists

**Deliberately not in v1:**

- Social features
- Gamification economy
- AI auto-planning
- iOS

## Usability bar (non-negotiable)

- Offline, no account for the user
- Works on Android 8+, low RAM
- Calm: no sound or animation overload
- Photos stay on device

## How we will know it works

Success is measured with real users, not demos:

- 7 of 10 families complete a morning routine with fewer prompts after 3 weeks
- Parent can build a 6-step routine in under 10 minutes
- App retained by 60% of pilot families at 8 weeks

## Why people will use it

Choiceworks is paid and iOS-first, Tiimo is subscription and English-centred; this is free, Indian-language and built for guardian setup.

## What exists today, and the gap

| Problem | Best existing solution | Covers it | What is still missing |
|---|---|---:|---|
| COG-031 Daily planning when days are unstructured | Daily planners, day centres; Tiimo (subscription) | 3/5 | Free guardian-set picture day plan for people who cannot self-plan |
| COG-032 Hygiene and self-care routines | Habitica, Tiimo, pill organisers | 3/5 | Picture step cards for hygiene routines set by a parent |
| COG-034 Unexpected changes to routine | Choiceworks (paid, iOS), Tiimo, social stories | 3/5 | Free Indian-language change warnings with pictures |
| COG-036 Visual schedules that adults can use | Choiceworks (paid), Visual Schedule Planner, Tiimo (subscription) | 3/5 | Free Android Indian-language adult visual schedules |
| COG-054 Transitions and unplanned change at school | Time Timer, ClassDojo, visual schedules | 3/5 | Teacher-pushed change notices with pictures |
| MKT-040 Visual schedules and routine apps for intellectual disability | Choiceworks (paid), First Then Visual Schedule (paid), Tiimo (freemium); Cboard is not a scheduler | 2/5 | Free, offline, local-language visual schedule with own photos. |

We only build where a real gap remains. If you know a free, working solution we missed, please open an issue: we would rather point people to it than duplicate it.

## Problems this project solves

Each row is also an open issue you can pick up.

| ID | Problem | Group | Severity | Reach | Feasibility | Priority | Existing solution covers it | Verdict |
|---|---|---|---:|---:|---:|---:|---:|---|
| [COG-031](docs/problems/COG-031.md) | Daily planning when days are unstructured | Dementia | 3/5 | 5/5 | 5/5 | **75**/125 | 3/5 | Build |
| [COG-032](docs/problems/COG-032.md) | Hygiene and self-care routines | Autism | 3/5 | 5/5 | 5/5 | **75**/125 | 3/5 | Build |
| [COG-034](docs/problems/COG-034.md) | Unexpected changes to routine | Autism | 4/5 | 4/5 | 4/5 | **64**/125 | 3/5 | Build |
| [COG-036](docs/problems/COG-036.md) | Visual schedules that adults can use | Autism | 3/5 | 4/5 | 5/5 | **60**/125 | 3/5 | Build |
| [COG-054](docs/problems/COG-054.md) | Transitions and unplanned change at school | Autism | 3/5 | 4/5 | 5/5 | **60**/125 | 3/5 | Build |
| [MKT-040](docs/problems/MKT-040.md) | Visual schedules and routine apps for intellectual disability | Intellectual disability | 3/5 | 4/5 | 5/5 | **60**/125 | 2/5 | Build |

Scores are 1 to 5 and are researcher judgements, not measurements. Priority = severity x reach x feasibility (max 125).

## How it reaches people

Special educators, therapists, autism NGOs, parent groups; Play Store and F-Droid.

## Technical direction

Flutter or Kotlin, SQLite, ARASAAC symbols, Piper offline TTS, WorkManager alarms.

**Builds on or contributes to:**

- Cboard symbol sets
- ARASAAC
- Piper TTS
- Cboard
- Open Board Format
- Open Symbols

## Risks

Perceived overlap with Tiimo/Choiceworks; content and voice localisation effort; adoption depends on therapists.

## Validate with

Special educators, occupational therapists, parents of autistic children with ID

## Citations

1. <https://reading.ac.uk/news/2024/Research-News/Autism-friendly-supermarkets-need-more-than-quiet-hours>
2. <https://centaur.reading.ac.uk/111401>

Market context for assistive technology (prices, market sizes, WHO access figures) is in the hub: [market-context.md](https://github.com/tarun-km/opensource-arena/blob/main/research/market-context.md).

## Contributing

Everyone is welcome: fork this repo, create your own branch, and send a pull request. I am open to changes to anything here, including the scope and the design, as long as it serves the people this is for. If you live with the disability this project serves, your feedback matters most. See [CONTRIBUTING.md](CONTRIBUTING.md) and the [Code of Conduct](CODE_OF_CONDUCT.md).

## Disclaimer

This project is at the research and design stage. The problem statements were researched with AI-assisted web research; unsourced entries and verdicts about existing tools are researcher judgement and may be wrong. It is not a medical device or an emergency service, and nothing here should be relied on for health or safety until it has been tested with real users and qualified professionals. Product names mentioned belong to their owners. Full disclaimer: [ABOUT.md](ABOUT.md#disclaimer-these-projects-belong-to-everyone).

## Licence

[MIT](LICENSE). Free for everyone, forever.
