import { LoggedSet } from "./sets";

// One training session that the lifter starts and finishes.
// Times are milliseconds since 1970 (Date.now()).
export type Workout = {
  id: string;
  startedAt: number;
  finishedAt: number | null;
  sets: LoggedSet[];
};

// A Workout with no activity for this long is stale: the app asks whether to finish it.
export const STALE_AFTER_MS = 4 * 60 * 60 * 1000;

// The Workout that has been started and not finished. There is at most one.
export function activeWorkout(workouts: Workout[]): Workout | undefined {
  return workouts.find((workout) => workout.finishedAt === null);
}

// Starts a new Workout, unless one is already active: then nothing changes.
export function startWorkout(workouts: Workout[], now: number): Workout[] {
  if (activeWorkout(workouts)) return workouts;

  return [...workouts, { id: String(now), startedAt: now, finishedAt: null, sets: [] }];
}

export function addSets(workouts: Workout[], workoutId: string, sets: LoggedSet[]): Workout[] {
  return workouts.map((workout) =>
    workout.id === workoutId ? { ...workout, sets: [...workout.sets, ...sets] } : workout
  );
}

export function removeSetFromWorkout(workouts: Workout[], workoutId: string, setId: string): Workout[] {
  return workouts.map((workout) =>
    workout.id === workoutId
      ? { ...workout, sets: workout.sets.filter((set) => set.id !== setId) }
      : workout
  );
}

// Finishes a Workout at the given time. A Workout with no Sets is not kept.
export function finishWorkout(workouts: Workout[], workoutId: string, at: number): Workout[] {
  const workout = workouts.find((w) => w.id === workoutId);
  if (!workout) return workouts;

  if (workout.sets.length === 0) {
    return workouts.filter((w) => w.id !== workoutId);
  }
  return workouts.map((w) => (w.id === workoutId ? { ...w, finishedAt: at } : w));
}

// When something last happened in a Workout: its last Set, or its start if it has none.
export function lastActivity(workout: Workout): number {
  return workout.sets.reduce((latest, set) => Math.max(latest, set.loggedAt), workout.startedAt);
}

export function isStale(workout: Workout, now: number): boolean {
  return workout.finishedAt === null && now - lastActivity(workout) >= STALE_AFTER_MS;
}

// Finishing a stale Workout records the time of its last Set, not the time you noticed.
export function finishStaleWorkout(workouts: Workout[], workoutId: string): Workout[] {
  const workout = workouts.find((w) => w.id === workoutId);
  if (!workout) return workouts;

  return finishWorkout(workouts, workoutId, lastActivity(workout));
}
