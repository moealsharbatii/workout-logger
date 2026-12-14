# Workouts are started and finished explicitly, not derived from dates

A Workout could have been derived by grouping Sets by calendar date, which needs no new stored data. We chose to store Workouts as their own records that the lifter explicitly starts and finishes, with every Set belonging to exactly one Workout, so that a session crossing midnight stays one Workout and two sessions on one day stay separate. The cost is an extra state to manage (at most one Active Workout, a prompt for a forgotten one) and wiping the Sets stored before this change, which were test data.
