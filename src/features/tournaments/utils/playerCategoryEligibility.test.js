import assert from "node:assert/strict";
import test from "node:test";
import { getPlayerCategoryIneligibility } from "./playerCategoryEligibility.js";

test("checks category gender requirements", () => {
  assert.equal(
    getPlayerCategoryIneligibility(
      { categoryCode: "MS" },
      { gender: "female" },
    ),
    "This category is for male players.",
  );
  assert.equal(
    getPlayerCategoryIneligibility(
      { categoryCode: "WS" },
      { gender: "female" },
    ),
    null,
  );
  assert.equal(
    getPlayerCategoryIneligibility(
      { categoryCode: "MS" },
      { gender: "" },
    ),
    "Add your gender to your profile to check eligibility.",
  );
});

test("checks maximum age inclusively and requires a birthday when restricted", () => {
  const category = {
    categoryCode: "MS",
    ageGroup: { name: "U15", age: 15 },
  };

  assert.equal(
    getPlayerCategoryIneligibility(category, {
      gender: "male",
      birthday: "2011-06-23",
    }),
    null,
  );
  assert.equal(
    getPlayerCategoryIneligibility(category, {
      gender: "male",
      birthday: "2004-06-23",
    }),
    "Players must be 15 or younger for this age group.",
  );
  assert.equal(
    getPlayerCategoryIneligibility(category, { gender: "male" }),
    "Add your birthday to your profile to check age eligibility.",
  );
});

test("does not apply restrictions to unrestricted categories", () => {
  assert.equal(
    getPlayerCategoryIneligibility(
      { categoryCode: "OD", ageGroup: null },
      { gender: "female" },
    ),
    null,
  );
});
