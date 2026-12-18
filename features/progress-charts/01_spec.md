# Progress charts - spec

Approved by the owner, 2026-12-18.

## Why
Every set is logged and editable, but there's no way yet to see whether you're getting stronger. Progress charts answer "am I improving on this lift?" at a glance: the heaviest weight you lift, the work you do, and your personal records, exercise by exercise. A weekly summary shows how much you trained, and the workout detail finally shows the total volume the owner held back from History.

## User stories
- As a lifter, I want to see how many workouts and how much volume I did each week, so that I can see whether I'm training consistently.
- As a lifter, I want to pick an exercise and see the heaviest weight I lifted on it over time, so that I know whether I'm getting stronger.
- As a lifter, I want to switch that chart to volume (weight × reps), so that I can see whether I'm doing more work.
- As a lifter doing bodyweight exercises (reps only), I want to see my reps over time, so that those exercises count too.
- As a lifter, I want to see my personal records for an exercise and when I set them, so that I know what to beat.
- As a lifter, I want to choose how far back the chart goes, so that I can look at the last month or my whole history.

## Scope
- In:
  - **Progress tab** (it shows "coming soon" today):
    - **Weekly summary** at the top (owner):
      - This week's workouts and total volume, e.g. "This week: 3 workouts · 12,400 kg".
      - A bar chart of the last 8 weeks' total volume. Tapping a bar shows that week's dates, workouts and volume.
      - Weeks start on Sunday, as in the History calendar. A workout counts in the week its start day falls in.
      - Total volume adds up every weighted set of every finished workout that week. Reps-only sets don't count toward it.
    - **Exercise list** under it: every exercise with at least one set in a finished workout, the most recently trained first, with search by name.
      - Each row shows the exercise's name, its photo or figure, and its heaviest set, e.g. "Best: 100 kg × 5", or "Best: 15 reps" for reps-only.
    - With no finished workouts, an empty state with a button that opens the Workout tab.
  - **Exercise progress screen**, opened from the list:
    - **A line chart, one point per workout** that had this exercise. The point's date is the workout's start day, as in History.
    - **A switch above the chart** (owner):
      - Weight exercises: **Heaviest weight** (the heaviest set that workout), shown first, and **Volume** (weight × reps, summed over that workout's sets).
      - Reps-only exercises: **Most reps** (in one set), shown first, and **Total reps** (all sets that workout).
    - **Time range** chips: 1M, 3M, 6M, 1Y, All, opening on 3M (owner). A range with no workouts says so.
    - **Tapping a point** shows its date, value and the set behind it (e.g. "17 Dec 2026 · 100 kg × 5"), with a link that opens that workout in History (owner).
    - **Personal records** under the chart, each with the date it was set (owner):
      - Weight exercises: heaviest weight, best estimated 1RM, most reps in one set, most volume in one workout.
      - Reps-only exercises: most reps in one set, most total reps in one workout.
      - Estimated 1RM is worked out from weight and reps (100 kg × 5 ≈ 117 kg). It's a record only, not a chart.
      - With a tie, the earlier date keeps the record.
  - **Total volume in History:** the workout detail shows "Volume: 4,250 kg", summed over all its weighted sets. The history list doesn't show it (owner).
  - **Rules for every number:**
    - Only finished workouts count, read straight from the saved sets, so a past workout edited or deleted in History changes the summary, charts and records at once.
    - Each weight is converted to the unit chosen in Settings before comparing or adding. A set typed in lb counts the same as its kg equivalent, and every value shows in the current unit with at most 2 decimals.
    - Sets in a superset count the same as any other set.
    - A deleted custom exercise that was logged stays in the Progress list with its name and photo (owner).
  - Full Arabic and right-to-left support, with Western digits. The time axes run right to left in Arabic.
- Out (not this feature):
  - The bodyweight chart: moved to `body-metrics`, on the Body tab with the other body measurements (owner).
  - Estimated 1RM as a chart, and best weight for each rep count (owner).
  - A "PR" mark while logging a workout (owner: not for now).
  - Total volume on the history list (owner).
  - Comparing two exercises on one chart, and muscle-group totals.
  - Export: `data-export`.

## Acceptance criteria
Each one testable on a phone in under a minute.

1. With finished workouts, the Progress tab lists every exercise that has logged sets, the most recently trained first. Each shows its best ("Best: 100 kg × 5", or "Best: 15 reps"). Searching "bench" leaves only the bench exercises. With no finished workouts, the empty state's button opens the Workout tab.
2. The weekly summary shows this week's workouts and total volume. Its bars show the last 8 weeks, starting on Sunday, and tapping a bar shows that week's dates, workouts and volume.
3. Opening Bench press shows a line chart of the heaviest weight, with one point per workout that had it, on the date the workout started. The switch changes it to Volume and back. Pull-up (reps only) shows Most reps and Total reps instead.
4. Tapping the 1M, 3M, 6M, 1Y and All chips changes how far back the chart goes; it opens on 3M. A range with no workouts says so.
5. Tapping a point shows its date, value and set ("17 Dec 2026 · 100 kg × 5"), and its link opens that workout in History.
6. The personal records show the heaviest weight, best estimated 1RM, most reps and most volume, each with its date. After logging a heavier set and finishing, the heaviest-weight record and the chart show the new set.
7. With lb chosen in Settings, the summary, every chart value and every record show in lb (100 kg → 220.46 lb). A workout edited or deleted in History changes them straight away.
8. The workout detail in History shows its total volume ("Volume: 4,250 kg"), and the list doesn't. In Arabic, the Progress tab and the progress screen are in Arabic and right to left.

Automated in 03_build (not a phone check):
- Only finished workouts count. A point's date and a workout's week come from its start in the phone's time zone; weeks start on Sunday.
- Heaviest weight, volume, most reps, total reps, estimated 1RM and weekly totals are computed correctly, including workouts that mix kg and lb sets.
- Records pick the right set and date; with a tie, the earlier date keeps the record.
- Reps-only sets never count toward weight, 1RM or volume.
- Values show in the current unit with at most 2 decimals; the saved sets are never changed.

## Data
- Reads **workout** (finished only: `ended_at` set; `started_at` for the date and week), **workout_exercise**, **workout_set** (`weight_value`, `weight_unit`, `reps`), **exercise** (hidden ones too, for names and photos; `logs_weight` to pick the charts), and `weight_unit` from **settings**.
- Writes nothing.
- No new tables or fields: best sets, records and volume are computed, not stored (as `data-model.md` already says).

## Depends on
- `workout-logging` and `workout-history`: the finished workouts and their sets, and the workout detail screen that gets the volume line.
- `exercise-library`: exercise names, photos, figures and `logs_weight`.
- `settings`: the weight unit and the Progress tab placeholder.

## Decided (owner, 2026-12-18)
- The bodyweight chart moves to `body-metrics`; this feature covers exercises only.
- The exercise chart shows the heaviest weight first, with a switch to volume. Reps-only exercises show reps instead.
- Personal records: heaviest weight, best estimated 1RM, most reps in one set, most volume in one workout. No best weight per rep count.
- Total volume shows on the workout detail, not on the history list.
- A weekly summary sits at the top of the Progress tab.
- No "PR" mark while logging, for now.
- Time ranges 1M, 3M, 6M, 1Y and All, opening on 3M.
- Deleted custom exercises that were logged stay in the Progress list.
- Tapping a point shows its date, value and set, with a link to that workout in History.

## Open questions
None.
