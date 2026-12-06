import { Types } from 'mongoose';
import { Activity, Team, User, Workout } from '../models/index.js';

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function httpError(message: string, status: number) {
  return Object.assign(new Error(message), { status });
}

export async function listActivities() {
  return Activity.find().lean();
}

export async function createActivity(_input: unknown) {
  if (!isRecord(_input)) {
    throw httpError('Activity details are required', 400);
  }

  const { userId, teamId, type, minutes } = _input;
  if (
    typeof userId !== 'string' ||
    !Types.ObjectId.isValid(userId) ||
    typeof teamId !== 'string' ||
    !Types.ObjectId.isValid(teamId) ||
    typeof type !== 'string' ||
    !type.trim() ||
    typeof minutes !== 'number' ||
    !Number.isFinite(minutes) ||
    minutes <= 0
  ) {
    throw httpError('Valid userId, teamId, type, and positive minutes are required', 400);
  }

  const [user, team] = await Promise.all([
    User.findById(userId).select('_id'),
    Team.findById(teamId).select('_id'),
  ]);
  if (!user || !team) {
    throw httpError('User or team was not found', 404);
  }

  return Activity.create({
    user: user._id,
    team: team._id,
    type: type.trim(),
    minutes,
    points: minutes,
    occurredAt: new Date(),
  });
}

export async function listTeams() {
  return Team.find().lean();
}

export async function createTeam(input: unknown) {
  if (!isRecord(input)) {
    throw httpError('Team details are required', 400);
  }

  const { name, mascot, members = [] } = input;
  if (
    typeof name !== 'string' ||
    !name.trim() ||
    typeof mascot !== 'string' ||
    !mascot.trim() ||
    !Array.isArray(members) ||
    !members.every((member): member is string => typeof member === 'string' && Types.ObjectId.isValid(member))
  ) {
    throw httpError('A team name, mascot, and valid member IDs are required', 400);
  }

  const users = await User.find({ _id: { $in: members } }).select('_id');
  if (users.length !== new Set(members).size) {
    throw httpError('One or more team members were not found', 404);
  }

  return Team.create({
    name: name.trim(),
    mascot: mascot.trim(),
    members: users.map((user) => user._id),
  });
}

export async function getLeaderboard() {
  const [teams, pointTotals] = await Promise.all([
    Team.find().lean(),
    Activity.aggregate<{ _id: Types.ObjectId; totalPoints: number }>([
      { $group: { _id: '$team', totalPoints: { $sum: '$points' } } },
    ]),
  ]);
  const totalsByTeam = new Map(pointTotals.map(({ _id, totalPoints }) => [_id.toString(), totalPoints]));
  const rankedTeams = teams
    .map((team) => ({
      teamName: team.name,
      totalPoints: totalsByTeam.get(team._id.toString()) ?? 0,
    }))
    .sort((left, right) => right.totalPoints - left.totalPoints || left.teamName.localeCompare(right.teamName));

  return rankedTeams.map((team, index) => ({ ...team, rank: index + 1 }));
}

export async function suggestWorkouts(userEmail: string) {
  const user = await User.findOne({ email: userEmail.trim().toLowerCase() }).select('_id fitnessGoal');
  if (!user) {
    throw httpError('User was not found', 404);
  }

  const [recentActivity, workouts] = await Promise.all([
    Activity.findOne({ user: user._id }).sort({ occurredAt: -1 }).select('type'),
    Workout.find().lean(),
  ]);
  const fitnessGoal = user.fitnessGoal.toLowerCase();
  const activityType = recentActivity?.type.toLowerCase();
  const activityFocus = activityType === 'run' || activityType === 'cycle' || activityType === 'walk'
    ? 'endurance'
    : activityType;

  return workouts
    .map((workout) => {
      const focus = workout.focus.toLowerCase();
      const goalMatch = focus === fitnessGoal;
      const activityMatch = focus === activityFocus || focus === activityType;
      const reason = goalMatch
        ? `Recommended for your ${user.fitnessGoal} goal${activityType ? ` and recent ${activityType} activity` : ''}.`
        : activityMatch
          ? `Recommended based on your recent ${activityType} activity.`
          : `Suggested as an additional ${workout.focus} workout.`;
      return { ...workout, reason, relevance: Number(goalMatch) * 2 + Number(activityMatch) };
    })
    .sort((left, right) => right.relevance - left.relevance || left.title.localeCompare(right.title))
    .map(({ relevance: _relevance, ...workout }) => workout);
}

export { User };
