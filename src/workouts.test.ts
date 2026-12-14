import { describe, expect, it } from '@jest/globals';
import { LoggedSet } from './sets';
import {
  activeWorkout,
  addSets,
  finishStaleWorkout,
  finishWorkout,
  isStale,
  lastActivity,
  removeSetFromWorkout,
  STALE_AFTER_MS,
  startWorkout,
  Workout,
} from './workouts';

const HOUR = 60 * 60 * 1000;
const START = Date.UTC(2026, 11, 10, 18, 0); // Thu 10 Dec 2026, 18:00 UTC

const set = (id: string, loggedAt: number): LoggedSet => ({
  id, exercise: 'Squat', weightKg: 180, reps: 4, rpe: 7, loggedAt,
});

const active = (sets: LoggedSet[] = []): Workout => ({
  id: 'w1', startedAt: START, finishedAt: null, sets,
});

describe('startWorkout', () => {
  it('starts an empty Active Workout at the given time', () => {
    const workouts = startWorkout([], START);

    expect(workouts).toEqual([{ id: String(START), startedAt: START, finishedAt: null, sets: [] }]);
    expect(activeWorkout(workouts)).toBe(workouts[0]);
  });

  it('does not start a second Workout while one is active', () => {
    const workouts = [active()];

    expect(startWorkout(workouts, START + HOUR)).toBe(workouts);
  });

  it('starts a new Workout when the others are all finished', () => {
    const finished: Workout = { ...active([set('s1', START)]), finishedAt: START + HOUR };
    const workouts = startWorkout([finished], START + 2 * HOUR);

    expect(workouts).toHaveLength(2);
    expect(activeWorkout(workouts)?.startedAt).toBe(START + 2 * HOUR);
  });
});

describe('activeWorkout', () => {
  it('is undefined when there are no Workouts', () => {
    expect(activeWorkout([])).toBeUndefined();
  });

  it('ignores Finished Workouts', () => {
    expect(activeWorkout([{ ...active(), finishedAt: START }])).toBeUndefined();
  });
});

describe('addSets and removeSetFromWorkout', () => {
  it('adds Sets to the end of the given Workout only', () => {
    const other: Workout = { ...active([set('x', START)]), id: 'w2', finishedAt: START };
    const result = addSets([active([set('s1', START)]), other], 'w1', [set('s2', START + 1)]);

    expect(result[0].sets.map((s) => s.id)).toEqual(['s1', 's2']);
    expect(result[1]).toBe(other);
  });

  it('removes only the Set with that id from that Workout', () => {
    const result = removeSetFromWorkout([active([set('s1', START), set('s2', START)])], 'w1', 's1');

    expect(result[0].sets.map((s) => s.id)).toEqual(['s2']);
  });
});

describe('finishWorkout', () => {
  it('records the finish time and keeps the Sets', () => {
    const result = finishWorkout([active([set('s1', START)])], 'w1', START + HOUR);

    expect(result).toEqual([{ ...active([set('s1', START)]), finishedAt: START + HOUR }]);
    expect(activeWorkout(result)).toBeUndefined();
  });

  it('throws away a Workout with no Sets instead of keeping it', () => {
    expect(finishWorkout([active()], 'w1', START + HOUR)).toEqual([]);
  });

  it('changes nothing for an unknown id', () => {
    const workouts = [active()];
    expect(finishWorkout(workouts, 'nope', START)).toBe(workouts);
  });
});

describe('lastActivity', () => {
  it('is the start time when there are no Sets', () => {
    expect(lastActivity(active())).toBe(START);
  });

  it('is the latest Set time, even if Sets are out of order', () => {
    const workout = active([set('a', START + 3 * HOUR), set('b', START + HOUR)]);
    expect(lastActivity(workout)).toBe(START + 3 * HOUR);
  });
});

describe('isStale', () => {
  it('uses a 4 hour cut-off', () => {
    expect(STALE_AFTER_MS).toBe(4 * HOUR);
  });

  it.each([
    [0, false],
    [4 * HOUR - 1, false], // just under the cut-off
    [4 * HOUR, true], // exactly at the cut-off
    [72 * HOUR, true], // started Monday, opened Thursday
  ])('a Workout idle for %i ms is stale: %s', (idle, expected) => {
    expect(isStale(active(), START + idle)).toBe(expected);
  });

  it('counts from the last Set, not the start', () => {
    const workout = active([set('s1', START + 2 * HOUR)]);

    expect(isStale(workout, START + 5 * HOUR)).toBe(false); // 3h after the last Set
    expect(isStale(workout, START + 6 * HOUR)).toBe(true); // 4h after the last Set
  });

  it('is never true for a Finished Workout', () => {
    expect(isStale({ ...active(), finishedAt: START }, START + 100 * HOUR)).toBe(false);
  });
});

describe('finishStaleWorkout', () => {
  it('finishes at the time of the last Set, not now', () => {
    const workout = active([set('s1', START + HOUR), set('s2', START + 2 * HOUR)]);
    const result = finishStaleWorkout([workout], 'w1');

    expect(result[0].finishedAt).toBe(START + 2 * HOUR);
  });

  it('throws away a stale Workout with no Sets', () => {
    expect(finishStaleWorkout([active()], 'w1')).toEqual([]);
  });
});
