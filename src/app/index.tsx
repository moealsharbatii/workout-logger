import { StatusBar } from "expo-status-bar";
import { useCallback, useEffect, useState } from "react";
import { loadWorkouts, saveWorkouts } from "../storage";
import {
  AppState,
  Pressable,
  SectionList,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { formatSet, LoggedSet, validateSet, groupByExercise } from "../sets";
import {
  activeWorkout,
  addSets,
  finishStaleWorkout,
  finishWorkout,
  isStale,
  removeSetFromWorkout,
  startWorkout,
  Workout,
} from "../workouts";

export default function WorkoutScreen() {
  // What's currently typed in the form
  const [exercise, setExercise] = useState("");
  const [weight, setWeight] = useState("");
  const [reps, setReps] = useState("");
  const [rpe, setRpe] = useState("");
  const [setCount, setSetCount] = useState("1");

  const [error, setError] = useState("");
  const [loaded, setLoaded] = useState(false);
  const [workouts, setWorkouts] = useState<Workout[]>([]);

  // The id of the Active Workout once the lifter has said "Keep going" to it,
  // so they are not asked again every time they come back to the app.
  const [keptGoing, setKeptGoing] = useState<string | null>(null);
  // Bumped whenever the app comes back to the foreground, so staleness is
  // checked against the time now, not the time the screen was first drawn.
  const [checkedAt, setCheckedAt] = useState(() => Date.now());

  useEffect(() => {
    async function load() {
      setWorkouts(await loadWorkouts());
      setCheckedAt(Date.now());
      setLoaded(true);
    }
    load();
  }, []);

  useEffect(() => {
    if (!loaded) return;
    saveWorkouts(workouts);
  }, [workouts, loaded]);

  useEffect(() => {
    const subscription = AppState.addEventListener("change", (state) => {
      if (state === "active") setCheckedAt(Date.now());
    });
    return () => subscription.remove();
  }, []);

  const active = activeWorkout(workouts);
  const askToFinish =
    active !== undefined && active.id !== keptGoing && isStale(active, checkedAt);

  const start = useCallback(() => {
    setWorkouts((current) => startWorkout(current, Date.now()));
  }, []);

  const logSet = useCallback(() => {
    if (!active) return;

    const result = validateSet({ exercise, weight, reps, rpe, sets: setCount });
    if (!result.ok) {
      setError(result.error);
      return;
    }
    setError("");
    // One entry per set, so 3 x 12 becomes three entries.
    const now = Date.now();
    const newSets: LoggedSet[] = [];
    for (let i = 0; i < result.count; i++) {
      newSets.push({ id: `${now}-${i}`, loggedAt: now, ...result.set });
    }
    setWorkouts(addSets(workouts, active.id, newSets));

    // The form keeps its values on purpose: the next set is usually the same
    // exercise and weight, so only small edits are needed. Sets goes back to 1.
    setSetCount("1");
  }, [active, exercise, weight, reps, rpe, setCount, workouts]);

  function deleteSet(id: string) {
    if (!active) return;
    setWorkouts(removeSetFromWorkout(workouts, active.id, id));
  }

  const finish = useCallback(() => {
    if (!active) return;
    setWorkouts(finishWorkout(workouts, active.id, Date.now()));
  }, [active, workouts]);

  if (!loaded) return <View style={styles.container} />;

  if (active && askToFinish) {
    return (
      <View style={styles.container}>
        <Text style={styles.title}>Workout</Text>
        <Text style={styles.prompt}>
          You still have a workout open from {formatDateTime(active.startedAt)}. Finish it?
        </Text>
        <Pressable
          style={styles.button}
          role="button"
          onPress={() => setWorkouts(finishStaleWorkout(workouts, active.id))}
        >
          <Text style={styles.buttonText}>Finish</Text>
        </Pressable>
        <Pressable
          style={styles.secondaryButton}
          role="button"
          onPress={() => setKeptGoing(active.id)}
        >
          <Text style={styles.secondaryButtonText}>Keep going</Text>
        </Pressable>
        <StatusBar style="auto" />
      </View>
    );
  }

  if (!active) {
    return (
      <View style={styles.container}>
        <Text style={styles.title}>Workout</Text>
        <Text style={styles.empty}>No workout running.</Text>
        <Pressable style={[styles.button, styles.spaced]} role="button" onPress={start}>
          <Text style={styles.buttonText}>Start workout</Text>
        </Pressable>
        <StatusBar style="auto" />
      </View>
    );
  }

  const sections = groupByExercise(active.sets).map((group) => ({
    title: group.exercise,
    data: group.sets,
  }));

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <View>
          <Text style={styles.title}>Workout</Text>
          <Text style={styles.started}>Started {formatDateTime(active.startedAt)}</Text>
        </View>
        <Pressable style={styles.finishButton} role="button" onPress={finish}>
          <Text style={styles.secondaryButtonText}>Finish workout</Text>
        </Pressable>
      </View>

      <TextInput
        style={styles.input}
        aria-label="Exercise"
        placeholder="Exercise (e.g. Squat)"
        value={exercise}
        onChangeText={setExercise}
      />
      <View style={styles.row}>
        <LabelledInput
          label="kg"
          value={weight}
          onChange={setWeight}
          keyboard="decimal-pad"
        />
        <LabelledInput
          label="Reps"
          value={reps}
          onChange={setReps}
          keyboard="number-pad"
        />
        <LabelledInput
          label="RPE"
          value={rpe}
          onChange={setRpe}
          keyboard="decimal-pad"
        />
        <LabelledInput
          label="Sets"
          value={setCount}
          onChange={setSetCount}
          keyboard="number-pad"
        />
      </View>

      {error !== "" && <Text style={styles.error}>{error}</Text>}

      <Pressable style={styles.button} role="button" onPress={logSet}>
        <Text style={styles.buttonText}>Log set</Text>
      </Pressable>

      <SectionList
        sections={sections}
        keyExtractor={(set) => set.id}
        renderSectionHeader={({ section }) => (
          <Text style={styles.setExercise}>{section.title}</Text>
        )}
        renderItem={({ item, index }) => (
          <View style={styles.setRow}>
            <Text>{formatSet(item, index + 1)}</Text>
            <Pressable
              role="button"
              aria-label={`Delete ${item.exercise} ${formatSet(item, index + 1)}`}
              onPress={() => deleteSet(item.id)}
            >
              <Text style={styles.delete}>Delete</Text>
            </Pressable>
          </View>
        )}
        ListEmptyComponent={
          <Text style={styles.empty}>No sets logged yet.</Text>
        }
      />

      <StatusBar style="auto" />
    </View>
  );
}

// "Thu 10 Dec, 18:05" in the phone's own language and clock style.
function formatDateTime(ms: number): string {
  const date = new Date(ms);
  const day = date.toLocaleDateString(undefined, { weekday: "short", day: "numeric", month: "short" });
  const time = date.toLocaleTimeString(undefined, { hour: "2-digit", minute: "2-digit" });
  return `${day}, ${time}`;
}

// A small number box with its label above it, used for kg, reps, RPE and sets.
function LabelledInput(props: {
  label: string;
  value: string;
  onChange: (text: string) => void;
  keyboard: "decimal-pad" | "number-pad";
}) {
  return (
    <View style={styles.small}>
      <Text style={styles.label}>{props.label}</Text>
      <TextInput
        style={styles.input}
        aria-label={props.label}
        keyboardType={props.keyboard}
        value={props.value}
        onChangeText={props.onChange}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#fff",
    paddingTop: 64,
    paddingHorizontal: 16,
  },
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-start",
    marginBottom: 16,
  },
  title: { fontSize: 24, fontWeight: "700" },
  started: { color: "#555", marginTop: 4 },
  prompt: { fontSize: 16, marginTop: 16, marginBottom: 16 },
  row: { flexDirection: "row", gap: 8 },
  small: { flex: 1 },
  label: { fontSize: 12, color: "#555", marginBottom: 4 },
  input: {
    borderWidth: 1,
    borderColor: "#ccc",
    borderRadius: 8,
    padding: 12,
    fontSize: 16,
    marginBottom: 8,
  },
  error: { color: "#c62828", marginBottom: 8 },
  button: {
    backgroundColor: "#111",
    borderRadius: 8,
    padding: 14,
    alignItems: "center",
    marginBottom: 16,
  },
  spaced: { marginTop: 16 },
  buttonText: { color: "#fff", fontSize: 16, fontWeight: "600" },
  secondaryButton: {
    borderWidth: 1,
    borderColor: "#111",
    borderRadius: 8,
    padding: 14,
    alignItems: "center",
  },
  finishButton: {
    borderWidth: 1,
    borderColor: "#111",
    borderRadius: 8,
    paddingVertical: 8,
    paddingHorizontal: 12,
  },
  secondaryButtonText: { color: "#111", fontSize: 16, fontWeight: "600" },
  setRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: "#eee",
  },
  delete: { color: "#c62828" },
  setExercise: { fontWeight: "600" },
  empty: { color: "#888", marginTop: 8 },
});
