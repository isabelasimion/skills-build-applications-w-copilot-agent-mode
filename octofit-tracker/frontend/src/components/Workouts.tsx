import { useApiResource } from '../hooks/useApiResource.js';

type WorkoutSuggestion = { _id?: string; title: string; focus?: string; reason?: string };
type WorkoutResponse = { suggestions: WorkoutSuggestion[] };

export default function Workouts() {
  const resource = useApiResource<WorkoutResponse>('/api/workouts/suggestions/mona%40example.com');

  return (
    <section className="card h-100">
      <div className="card-body">
        <h2 className="h4">Workout suggestions</h2>
        <p>Recommend workouts from activity patterns.</p>
        {resource.status === 'loading' && <p role="status">Loading workout suggestions...</p>}
        {resource.status === 'error' && <p role="alert">Unable to load workout suggestions: {resource.message}</p>}
        {resource.status === 'success' && resource.data.suggestions.length === 0 && <p>No workout suggestions yet.</p>}
        {resource.status === 'success' && resource.data.suggestions.length > 0 && (
          <ul>
            {resource.data.suggestions.map((suggestion, index) => (
              <li key={suggestion._id ?? `${suggestion.title}-${index}`}>
                <strong>{suggestion.title}</strong>
                {suggestion.focus ? ` - ${suggestion.focus}` : ''}
                {suggestion.reason ? `: ${suggestion.reason}` : ''}
              </li>
            ))}
          </ul>
        )}
      </div>
    </section>
  );
}
