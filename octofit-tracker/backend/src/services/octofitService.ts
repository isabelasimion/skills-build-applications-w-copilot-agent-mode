import { Activity, Team, User, Workout } from '../models/index.js';

const supportedActivityTypes = new Set([
  'run',
  'cycle',
  'walk',
  'cardio',
  'strength',
  'weights',
  'weightlifting',
]);

type ServiceError = Error & { status: number };

function serviceError(status: number, message: string): ServiceError {
  return Object.assign(new Error(message), { status });
}

function isRecord(input: unknown): input is Record<string, unknown> {
  return typeof input === 'object' && input !== null && !Array.isArray(input);
}

function isObjectId(input: unknown): input is string {
  return typeof input === 'string' && /^[a-f\d]{24}$/i.test(input);
}

function isNonEmptyString(input: unknown): input is string {
  return typeof input === 'string' && input.trim().length > 0;
}

export async function listActivities() {
  return Activity.find().lean();
}

export async function createActivity(input: unknown) {
  if (!isRecord(input)
    || !isObjectId(input.userId)
    || !isObjectId(input.teamId)
    || !isNonEmptyString(input.type)
    || typeof input.minutes !== 'number'
    || !Number.isSafeInteger(input.minutes)
    || input.minutes <= 0) {
    throw serviceError(400, 'A valid user, team, activity type, and positive whole-minute duration are required');
  }

  const type = input.type.trim().toLowerCase();
  if (!supportedActivityTypes.has(type)) {
    throw serviceError(400, 'Activity type must be run, cycle, walk, cardio, strength, weights, or weightlifting');
  }

  const [user, team] = await Promise.all([
    User.findById(input.userId).select('_id').lean(),
    Team.findById(input.teamId).select('_id').lean(),
  ]);
  if (!user || !team) throw serviceError(404, 'The activity user or team was not found');

  return Activity.create({
    user: user._id,
    team: team._id,
    type,
    minutes: input.minutes,
    points: input.minutes,
    occurredAt: new Date(),
  });
}

export async function listTeams() {
  return Team.find().lean();
}

export async function createTeam(input: unknown) {
  if (!isRecord(input) || !isNonEmptyString(input.name) || !isNonEmptyString(input.mascot)) {
    throw serviceError(400, 'A team name and mascot are required');
  }

  const requestedMembers = input.members === undefined ? [] : input.members;
  if (!Array.isArray(requestedMembers) || !requestedMembers.every(isObjectId)) {
    throw serviceError(400, 'Team members must be an array of valid user IDs');
  }

  const members = [...new Set(requestedMembers)];
  if (members.length > 0) {
    const existingMembers = await User.countDocuments({ _id: { $in: members } });
    if (existingMembers !== members.length) throw serviceError(404, 'One or more team members were not found');
  }

  return Team.create({
    name: input.name.trim(),
    mascot: input.mascot.trim(),
    members,
  });
}

export async function getLeaderboard() {
  const [teams, activityTotals] = await Promise.all([
    Team.find().select('name').lean(),
    Activity.aggregate([
      { $group: { _id: '$team', totalPoints: { $sum: '$points' } } },
    ]),
  ]);
  const pointsByTeam = new Map<string, number>(
    activityTotals.map((entry) => [String(entry._id), entry.totalPoints]),
  );

  return teams
    .map((team) => ({
      teamName: team.name,
      totalPoints: pointsByTeam.get(String(team._id)) ?? 0,
    }))
    .sort((left, right) => right.totalPoints - left.totalPoints || left.teamName.localeCompare(right.teamName))
    .map((team, index) => ({ ...team, rank: index + 1 }));
}

function focusFromActivity(type: string) {
  const normalizedType = type.toLowerCase();
  if (['run', 'cycle', 'walk', 'cardio'].includes(normalizedType)) return 'endurance';
  if (['strength', 'weights', 'weightlifting'].includes(normalizedType)) return 'strength';
  return normalizedType;
}

export async function suggestWorkouts(userEmail: string) {
  const user = await User.findOne({ email: userEmail.trim().toLowerCase() }).lean();
  if (!user) throw serviceError(404, 'No user was found for that email address');

  const [workouts, recentActivities] = await Promise.all([
    Workout.find().lean(),
    Activity.find({ user: user._id }).sort({ occurredAt: -1 }).limit(10).lean(),
  ]);

  const goal = user.fitnessGoal.trim().toLowerCase();
  const recentFocus = recentActivities[0] ? focusFromActivity(recentActivities[0].type) : undefined;
  const matchingGoal = workouts.some((workout) => workout.focus.toLowerCase() === goal);
  const preferredFocus = matchingGoal ? goal : recentFocus;
  const reason = matchingGoal
    ? `Recommended for your ${user.fitnessGoal} fitness goal.`
    : recentFocus
      ? `Recommended based on your recent ${recentActivities[0].type} activity.`
      : `Recommended for your ${user.fitnessGoal} fitness goal.`;

  return workouts
    .map((workout, index) => ({ workout, index }))
    .sort((left, right) => {
      const leftMatches = left.workout.focus.toLowerCase() === preferredFocus;
      const rightMatches = right.workout.focus.toLowerCase() === preferredFocus;
      return Number(rightMatches) - Number(leftMatches) || left.index - right.index;
    })
    .map(({ workout }, index) => ({
      ...workout,
      reason: index === 0 ? reason : `Also recommended as a ${workout.focus} workout.`,
    }));
}

export { User };
