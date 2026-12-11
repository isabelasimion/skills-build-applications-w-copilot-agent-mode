import { useApiResource } from '../hooks/useApiResource.js';

type LeaderboardEntry = { teamName: string; totalPoints: number; rank: number };
type LeaderboardResponse = { leaderboard: LeaderboardEntry[] };

export default function Leaderboard() {
  const resource = useApiResource<LeaderboardResponse>('/api/leaderboard');

  return (
    <section className="card h-100">
      <div className="card-body">
        <h2 className="h4">Leaderboard</h2>
        <p>Compare team point totals.</p>
        {resource.status === 'loading' && <p role="status">Loading leaderboard...</p>}
        {resource.status === 'error' && <p role="alert">Unable to load leaderboard: {resource.message}</p>}
        {resource.status === 'success' && resource.data.leaderboard.length === 0 && <p>No leaderboard scores yet.</p>}
        {resource.status === 'success' && resource.data.leaderboard.length > 0 && (
          <ol>
            {resource.data.leaderboard.map((entry) => (
              <li key={`${entry.rank}-${entry.teamName}`}>
                {entry.teamName} - {entry.totalPoints} points
              </li>
            ))}
          </ol>
        )}
      </div>
    </section>
  );
}
