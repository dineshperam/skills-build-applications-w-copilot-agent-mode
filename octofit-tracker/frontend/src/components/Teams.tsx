import { getJson } from '../api/client.js';
import { useApiData } from '../hooks/useApiData.js';

type Team = { _id?: string; name: string; mascot?: string; members: string[] };
type TeamResponse = { teams: Team[] };
const loadTeams = () => getJson<TeamResponse>('/api/teams');

export default function Teams() {
  const { data, error, loading } = useApiData(loadTeams);

  return (
    <section className="card h-100">
      <div className="card-body">
        <h2 className="h4">Teams</h2>
        <p>Manage teams and members.</p>
        {loading && <p role="status">Loading teams...</p>}
        {error && <p role="alert">Unable to load teams: {error}</p>}
        {data && data.teams.length === 0 && <p>No teams found.</p>}
        {data && data.teams.length > 0 && (
          <ul className="list-group">
            {data.teams.map((team, index) => (
              <li className="list-group-item" key={team._id ?? `${team.name}-${index}`}>
                <strong>{team.name}</strong>
                {team.mascot && <span> — {team.mascot}</span>}
                <p className="mb-0">Members: {team.members.join(', ') || 'None'}</p>
              </li>
            ))}
          </ul>
        )}
      </div>
    </section>
  );
}
