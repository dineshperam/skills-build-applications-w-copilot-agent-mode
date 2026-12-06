import { getJson } from '../api/client.js';
import { useApiData } from '../hooks/useApiData.js';

type Activity = { _id?: string; type: string; minutes: number; points: number };
type ActivityResponse = { activities: Activity[] };
const loadActivities = () => getJson<ActivityResponse>('/api/activities');

export default function Activities() {
  const { data, error, loading } = useApiData(loadActivities);

  return (
    <section className="card h-100">
      <div className="card-body">
        <h2 className="h4">Activities</h2>
        <p>Track student activity minutes and points.</p>
        {loading && <p role="status">Loading activities...</p>}
        {error && <p role="alert">Unable to load activities: {error}</p>}
        {data && data.activities.length === 0 && <p>No activities found.</p>}
        {data && data.activities.length > 0 && (
          <ul className="list-group">
            {data.activities.map((activity, index) => (
              <li className="list-group-item" key={activity._id ?? `${activity.type}-${index}`}>
                {activity.type}: {activity.minutes} minutes, {activity.points} points
              </li>
            ))}
          </ul>
        )}
      </div>
    </section>
  );
}
