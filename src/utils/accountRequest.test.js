import { getAccountRequestConflictMessage } from "./accountRequest";

test("allows a new account request when only rejected or deleted profiles remain", () => {
  expect(
    getAccountRequestConflictMessage([
      { status: "Rejected" },
      { status: "Deleted" },
    ])
  ).toBeNull();
});

test("still blocks an existing or pending account when another profile was rejected", () => {
  expect(
    getAccountRequestConflictMessage([
      { status: "Rejected" },
      { status: "Pending Approval" },
    ])
  ).toBe("Your account request is already pending admin approval.");
  expect(
    getAccountRequestConflictMessage([
      { status: "Rejected" },
      { status: "Active" },
    ])
  ).toBe("An account already exists for this email.");
});
