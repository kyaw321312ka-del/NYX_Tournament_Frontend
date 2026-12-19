import { calculateAge } from "../../players/utils/calculateAge.js";

const REQUIRED_GENDER_BY_CATEGORY = {
  MS: "male",
  MD: "male",
  WS: "female",
  WD: "female",
};

export function getPlayerCategoryIneligibility(category, player) {
  const categoryCode = String(category?.categoryCode || "").toUpperCase();
  const requiredGender = REQUIRED_GENDER_BY_CATEGORY[categoryCode];

  if (requiredGender) {
    const gender = String(player?.gender || "").trim().toLowerCase();
    if (!gender) {
      return "Add your gender to your profile to check eligibility.";
    }
    if (gender !== requiredGender) {
      return `This category is for ${requiredGender === "male" ? "male" : "female"} players.`;
    }
  }

  const ageGroup = category?.ageGroup;
  const maximumAgeValue =
    (typeof ageGroup === "object" && ageGroup
      ? ageGroup.age ?? ageGroup.maximumAge
      : null) ?? category?.maximumAge;

  if (maximumAgeValue == null) {
    return null;
  }

  const maximumAge = Number(maximumAgeValue);
  if (!Number.isInteger(maximumAge) || maximumAge < 0) {
    return "Age eligibility for this category is unavailable.";
  }

  const age = Number.isInteger(player?.age)
    ? player.age
    : calculateAge(player?.birthday);
  if (age == null) {
    return "Add your birthday to your profile to check age eligibility.";
  }
  if (age > maximumAge) {
    return `Players must be ${maximumAge} or younger for this age group.`;
  }

  return null;
}
