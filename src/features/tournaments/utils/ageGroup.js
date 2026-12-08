export function getAgeGroupLabel(category) {
  const ageGroup = category.ageGroup;
  const name =
    (typeof ageGroup === "object" && ageGroup
      ? ageGroup.name || ageGroup.ageGroupName
      : typeof ageGroup === "string" && !/^\d+$/.test(ageGroup)
        ? ageGroup
        : null) ||
    category.ageGroupName ||
    category.ageGroupLabel;
  const age =
    typeof ageGroup === "object" && ageGroup
      ? ageGroup.age ?? ageGroup.maximumAge
      : category.maximumAge;

  if (!name) return "Open / no age limit";
  return age == null ? name : `${name} (maximum age ${age})`;
}
