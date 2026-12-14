import AsyncStorage from "@react-native-async-storage/async-storage";
import { Workout } from "./workouts";

const KEY = "workouts";

// Before Workouts existed, loose sets were saved under this key.
// That data was only test data, so it is deleted rather than converted (ADR 0001).
const OLD_SETS_KEY = "sets";

export async function saveWorkouts(workouts: Workout[]): Promise<void> {
  await AsyncStorage.setItem(KEY, JSON.stringify(workouts));
}

export async function loadWorkouts(): Promise<Workout[]> {
  try {
    await AsyncStorage.removeItem(OLD_SETS_KEY);

    const result = await AsyncStorage.getItem(KEY);
    if (result == null) return [];
    return JSON.parse(result);
  } catch {
    return [];
  }
}
