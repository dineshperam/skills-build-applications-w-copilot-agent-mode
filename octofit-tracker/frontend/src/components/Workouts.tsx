import { getJson } from '../api/client.js';
import { useApiData } from '../hooks/useApiData.js';

type WorkoutSuggestion = {
  title: string;
  focus?: string;
  minutes?: number;
  difficulty?: string;
  reason?: string;
};
type WorkoutResponse = { suggestions: WorkoutSuggestion[] };
const loadSuggestions = () => getJson<WorkoutResponse>(
  `/api/workouts/suggestions/${encodeURIComponent('mona@example.com')}`,
);

export default function Workouts() {
  const { data, error, loading } = useApiData(loadSuggestions);

  return (
    <section className="card h-100">
      <div className="card-body">
        <h2 className="h4">Workout suggestions</h2>
        <p>Recommend workouts from activity patterns.</p>
        {loading && <p role="status">Loading workout suggestions...</p>}
        {error && <p role="alert">Unable to load workout suggestions: {error}</p>}
        {data && data.suggestions.length === 0 && <p>No workout suggestions available.</p>}
        {data && data.suggestions.length > 0 && (
          <ul className="list-group">
            {data.suggestions.map((workout, index) => (
              <li className="list-group-item" key={`${workout.title}-${index}`}>
                <strong>{workout.title}</strong>
                {workout.focus && <span> — {workout.focus}</span>}
                {workout.minutes !== undefined && <span> · {workout.minutes} minutes</span>}
                {workout.difficulty && <span> · {workout.difficulty}</span>}
                {workout.reason && <p className="mb-0">{workout.reason}</p>}
              </li>
            ))}
          </ul>
        )}
      </div>
    </section>
  );
}
