import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import request from 'supertest';
import { MongoMemoryServer } from 'mongodb-memory-server';
import mongoose from 'mongoose';
import { createApp } from '../src/app.js';
import { Activity, Team, User } from '../src/models/index.js';

let mongo: MongoMemoryServer;
const app = createApp();

beforeAll(async () => {
  mongo = await MongoMemoryServer.create();
  await mongoose.connect(mongo.getUri());
}, 60_000);
afterAll(async () => {
  await mongoose.disconnect();
  await mongo.stop();
});
beforeEach(async () => {
  await Promise.all([Activity.deleteMany({}), Team.deleteMany({}), User.deleteMany({})]);
});

async function createUserAndTeam() {
  const team = await Team.create({ name: 'Octocats', mascot: 'Mona' });
  const user = await User.create({
    name: 'Mona',
    email: 'mona@example.com',
    team: team._id,
    fitnessGoal: 'endurance',
  });
  return { team, user };
}

describe('activity input validation', () => {
  it('accepts supported activity types with positive whole-minute durations', async () => {
    const { team, user } = await createUserAndTeam();
    const supportedTypes = ['run', 'cycle', 'walk', 'cardio', 'strength', 'weights', 'weightlifting'];

    for (const type of supportedTypes) {
      const response = await request(app).post('/api/activities').send({
        userId: user._id.toString(),
        teamId: team._id.toString(),
        type,
        minutes: 1,
      });
      expect(response.status).toBe(201);
      expect(response.body.activity.type).toBe(type);
    }

    expect(await Activity.countDocuments()).toBe(supportedTypes.length);
  });

  it('rejects unsupported types and non-positive or fractional minutes without writing records', async () => {
    const { team, user } = await createUserAndTeam();
    const invalidCases = [
      { type: 'swim', minutes: 30 },
      { type: 'run', minutes: 0 },
      { type: 'run', minutes: -1 },
      { type: 'run', minutes: 1.5 },
      { type: 'run', minutes: '30' },
    ];

    for (const invalid of invalidCases) {
      const response = await request(app).post('/api/activities').send({
        userId: user._id.toString(),
        teamId: team._id.toString(),
        ...invalid,
      });
      expect(response.status).toBe(400);
    }

    expect(await Activity.countDocuments()).toBe(0);
  });
});
