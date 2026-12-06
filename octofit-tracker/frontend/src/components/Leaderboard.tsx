import { getJson } from '../api/client.js';
import { useApiData } from '../hooks/useApiData.js';

type LeaderboardEntry = { teamName: string; totalPoints: number; rank: number };
type LeaderboardResponse = { leaderboard: LeaderboardEntry[] };
const loadLeaderboard = () => getJson<LeaderboardResponse>('/api/leaderboard');

export default function Leaderboard() {
  const { data, error, loading } = useApiData(loadLeaderboard);

  return (
    <section className="card h-100">
      <div className="card-body">
        <h2 className="h4">Leaderboard</h2>
        <p>Compare team point totals.</p>
        {loading && <p role="status">Loading leaderboard...</p>}
        {error && <p role="alert">Unable to load leaderboard: {error}</p>}
        {data && data.leaderboard.length === 0 && <p>No leaderboard rankings available.</p>}
        {data && data.leaderboard.length > 0 && (
          <ol className="list-group list-group-numbered">
            {data.leaderboard.map((entry) => (
              <li className="list-group-item" key={entry.rank}>
                <strong>{entry.teamName}</strong>: {entry.totalPoints} points
              </li>
            ))}
          </ol>
        )}
      </div>
    </section>
  );
}
