import { beforeEach, describe, expect, it, jest } from '@jest/globals';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { loadWorkouts, saveWorkouts } from './storage';
import { Workout } from './workouts';

jest.mock('@react-native-async-storage/async-storage', () =>
  require('@react-native-async-storage/async-storage/jest/async-storage-mock')
);

beforeEach(async () => {
  await AsyncStorage.clear();   // every test starts with empty storage
});

const workout: Workout = {
  id: '1',
  startedAt: 1000,
  finishedAt: null,
  sets: [{ id: 's1', exercise: 'Squat', weightKg: 100, reps: 5, rpe: 9, loggedAt: 2000 }],
};

describe('loadWorkouts', () => {
  it('returns an empty list when nothing is saved', async () => {
    expect(await loadWorkouts()).toEqual([]);
  });

  it('returns an empty list with corrupt data', async () => {
    await AsyncStorage.setItem('workouts', '{ oops');
    expect(await loadWorkouts()).toEqual([]);
  });

  it('returns what was saved', async () => {
    await saveWorkouts([workout]);
    expect(await loadWorkouts()).toEqual([workout]);
  });

  it('deletes sets saved the old way, before Workouts existed', async () => {
    await AsyncStorage.setItem('sets', JSON.stringify([{ id: 'old', exercise: 'Bench' }]));

    expect(await loadWorkouts()).toEqual([]);
    expect(await AsyncStorage.getItem('sets')).toBeNull();
  });

  it('keeps saved Workouts while deleting the old sets', async () => {
    await saveWorkouts([workout]);
    await AsyncStorage.setItem('sets', '[]');

    expect(await loadWorkouts()).toEqual([workout]);
    expect(await AsyncStorage.getItem('sets')).toBeNull();
  });
});
