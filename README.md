# Sculpt

A personal fitness app that works like a digital personal trainer and nutritionist. Its main
program, **Lean & Toned**, helps you lose fat, build muscle and stay fit, with 3, 4, 5 or 6
training days a week. It also has animated exercise guides, tracking, meal plans, hydration,
steps, goals and reminders. Built with Expo SDK 57 (React Native) and TypeScript.

The app was called REPORA before. The database file, session key and Android package id
(`com.repora.app`) keep the old name so existing installs update in place and keep their data.

Everything runs on the device. There is no server, no account service and no paid dependency.
Data lives in a local SQLite database.

## Run it

```bash
npm install
npm start        # scan the QR code with the Expo Go app on your phone
npm run web      # preview in a browser on this computer
```

Checks:

```bash
npx tsc --noEmit    # typecheck
npx expo lint       # lint
npx expo-doctor     # dependency and config health
```

Do not run `npm audit fix --force`. It replaces Expo's pinned versions with incompatible ones.
Use `npx expo install --fix` to repair versions.

## What is in the app

- **Plan setup**: level, goal, days per week, session length, home or gym, equipment, joint
  limitations and food preference. Generates a 4, 8 or 12 week program with phases, a deload
  week and progression.
- **Lean & Toned program**: a split for each number of training days.

  | Days | Split |
  | --- | --- |
  | 3 | Full body A, B, C |
  | 4 | Upper, Lower, Shoulders & Arms, Glutes & Core |
  | 5 | Upper, Lower, Conditioning & Core, Shoulders & Arms, Glutes & Core |
  | 6 | Push, Legs, Pull, Conditioning & Core, Shoulders & Arms, Glutes & Core |

  Beginners on 6 days get a second conditioning circuit instead of a fifth lifting day. Rep
  ranges change each 4-week phase (8–12, then 6–10, then 6–8 on the main lifts). HIIT finishers
  follow upper-body days only. The plan tab switches between 3, 4, 5 and 6 days in one tap and
  shows the week, the cardio and step targets, and coach tips.
- **Conditioning circuits**: the workout player runs one set of each exercise in turn, rests
  between rounds and repeats.
- **Adaptive coaching**:
  - Every two weeks the app compares 7-day average weights. Losing more than 1% a week adds
    150 kcal. Weight and waist flat for three weeks, while more than 1 kg above target, removes
    150 kcal. The total change stays within ±300 kcal.
  - If at least two main lifts drop in two sessions in a row, the home screen offers an early
    deload week.
  - Optional carb cycling gives training days more calories and rest days fewer, with the same
    weekly total.
  - Plans built by older versions show a one-tap rebuild card.
- **Workout player**: one exercise at a time with an animated demonstration, target reps,
  weight and rep steppers, rest timer, swap for an alternative, and a summary with new records.
- **Exercise guides**: start position, steps, form, breathing and common mistakes for 50
  exercises in English, Hindi and Hinglish.
- **Progress**: workout consistency, muscle coverage, strength and volume charts, personal records.
- **Nutrition**: Lean & Toned calorie targets use a deficit sized to body fat (from logged body
  fat, waist or BMI), 2 g protein per kg and the latest logged weight. A vegetarian, eggetarian
  or non-veg Indian meal plan is scaled to those targets, and each meal logs in one tap.
- **Body, water, steps, goals, achievements, reminders** and a PDF progress report.
- **Trainer notes** on the home screen, built from the user's history.

## Code map

| Folder | Contents |
| --- | --- |
| `src/app` | Screens (Expo Router file-based routes) |
| `src/components` | Shared UI, charts, the exercise animation |
| `src/data` | Exercise table, pose animations, exercise text in three languages, foods |
| `src/domain` | Pure logic: plan generator, progression, stats, nutrition targets, trainer notes |
| `src/db` | SQLite schema, migrations and queries |
| `src/i18n` | Interface text in three languages |
| `src/state` | App state, timers, step sensor, notifications, report |

`src/domain` has no React or Expo imports, so features such as AI recommendations, form analysis,
wearable sync or trainer accounts can build on it without touching the screens.

## Adding content

- **Exercise**: add a row in `src/data/exercises.ts`, a pose animation in `src/data/poses.ts`,
  and text in each file under `src/data/text`.
- **Interface text**: add the key to `src/i18n/en.ts`. TypeScript then reports the missing
  translation in `hi.ts` and `hinglish.ts`.
- **Database change**: append a new step to `MIGRATIONS` in `src/db/schema.ts`.

## Known limits

- Accounts are local to one phone. There is no sync, backup or password reset.
- On Android the step sensor counts only while the app is open. The day's total can be typed in.
- Reminders need Android or iOS. They are not available in the browser preview.
- Food values are typical servings and approximate.
