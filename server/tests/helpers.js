// Shared helpers for the API tests.
//
// Users are created straight in the database and their tokens signed
// with jwt.sign, exactly as the login controller does. That way only
// auth.test.js and rateLimit.test.js call /register and /login, and the
// rate limiter (10 per IP per 15 min) never interferes with other tests.
const request = require("supertest");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");

const app = require("../app");
const User = require("../models/User");

const DEFAULT_PASSWORD = "Password123";

let userCounter = 0;

// Insert a user directly. bcrypt cost 4 (not 12) keeps tests fast;
// bcrypt.compare works with any cost, so login still accepts it.
const createUser = async (overrides = {}) => {
  userCounter += 1;
  const { password = DEFAULT_PASSWORD, ...rest } = overrides;

  return User.create({
    name: `Test User ${userCounter}`,
    email: `user${userCounter}@example.com`,
    password: await bcrypt.hash(password, 4),
    ...rest
  });
};

// Same payload, secret and lifetime as loginUser in authController.js
const tokenFor = (user) =>
  jwt.sign({ id: user._id, role: user.role }, process.env.JWT_SECRET, {
    expiresIn: "1d"
  });

const auth = (token) => ({ Authorization: `Bearer ${token}` });

// A user plus a ready-to-use token
const createUserWithToken = async (overrides) => {
  const user = await createUser(overrides);
  return { user, token: tokenFor(user) };
};

// Create a project through the API and return it
const createProject = async (token, overrides = {}) => {
  const res = await request(app)
    .post("/api/projects")
    .set(auth(token))
    .send({ name: "Test Project", description: "A test project", ...overrides });

  if (res.status !== 201) {
    throw new Error(`createProject failed: ${res.status} ${JSON.stringify(res.body)}`);
  }
  return res.body.project;
};

// Create a task through the API and return it
const createTask = async (token, projectId, overrides = {}) => {
  const res = await request(app)
    .post(`/api/tasks/${projectId}`)
    .set(auth(token))
    .send({ title: "Test Task", ...overrides });

  if (res.status !== 201) {
    throw new Error(`createTask failed: ${res.status} ${JSON.stringify(res.body)}`);
  }
  return res.body.task;
};

module.exports = {
  app,
  request,
  DEFAULT_PASSWORD,
  createUser,
  tokenFor,
  auth,
  createUserWithToken,
  createProject,
  createTask
};
