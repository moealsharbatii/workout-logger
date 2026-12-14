# Workout Logger

A logbook for lifters: record the sets you do in a training session and look back at past sessions.

## Language

**Workout**:
One training session that the lifter explicitly starts and finishes; every Set logged belongs to exactly one Workout.
_Avoid_: Session, day, training day

**Active Workout**:
The one Workout that has been started and not yet finished; there is at most one at a time, and Sets can only be logged while one exists (or into a Finished Workout from History).
_Avoid_: Current workout, open workout, today's workout

**Stale Workout**:
An Active Workout with no activity for several hours, which the lifter is asked to finish or keep going.
_Avoid_: Abandoned workout, forgotten workout

**Finished Workout**:
A Workout that has a finish time; a Workout with no Sets is never kept as finished.
_Avoid_: Past workout, completed workout

**Set**:
One performance of an exercise at a given weight, reps and RPE, logged into a Workout.
_Avoid_: Entry, log, rep (a rep is one repetition within a Set)

**Exercise**:
The movement a Set is performed on, identified by name ignoring capitals ("squat" and "Squat" are the same Exercise).
_Avoid_: Lift, movement

**History**:
The list of past Workouts, which the lifter can open to view or correct.
_Avoid_: Log, archive
