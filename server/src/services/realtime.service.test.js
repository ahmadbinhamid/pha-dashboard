// services/realtime.service.test.js
// Staff sockets only join rooms their membership allows. Needs no database.

const test = require("node:test");
const assert = require("node:assert/strict");
const mongoose = require("mongoose");
const membershipService = require("./membership.service");
const { subscribeStaff } = require("./realtime.service");

const USER = String(new mongoose.Types.ObjectId());
const [STORE_A, STORE_B] = [1, 2].map(() => String(new mongoose.Types.ObjectId()));

function fakeSocket(sub = USER) {
  const rooms = new Set();
  return {
    rooms,
    data: {},
    user: sub ? { sub } : null,
    join: async (names) => names.forEach((n) => rooms.add(n)),
    leave: async (name) => rooms.delete(name),
  };
}

const withMembership = (t, byTenant) =>
  t.mock.method(membershipService, "getMembership", async (_user, tenantId) => byTenant[tenantId] ?? null);

const member = (permissions, status = "active") => ({ status, role_id: { name: "Sales", permissions } });

test("a stranger, a suspended member and a guest join nothing", async (t) => {
  withMembership(t, { [STORE_A]: member(["orders.view"], "suspended") });
  for (const [socket, tenant] of [[fakeSocket(), STORE_A], [fakeSocket(), STORE_B], [fakeSocket(null), STORE_A]]) {
    assert.equal(await subscribeStaff(socket, tenant), false);
    assert.equal(socket.rooms.size, 0);
  }
});

test("the orders room needs orders.view", async (t) => {
  withMembership(t, { [STORE_A]: member([]) });
  const socket = fakeSocket();
  assert.equal(await subscribeStaff(socket, STORE_A), true);
  assert.deepEqual([...socket.rooms], [`user:${STORE_A}:${USER}`]);
});

test("switching store leaves the first store's rooms", async (t) => {
  withMembership(t, { [STORE_A]: member(["orders.view"]), [STORE_B]: member(["orders.view"]) });
  const socket = fakeSocket();
  await subscribeStaff(socket, STORE_A);
  await subscribeStaff(socket, STORE_B);
  assert.deepEqual([...socket.rooms].sort(), [`orders:${STORE_B}`, `user:${STORE_B}:${USER}`].sort());
});
