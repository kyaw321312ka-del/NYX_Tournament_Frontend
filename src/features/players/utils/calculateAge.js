export function calculateAge(birthday, today = new Date()) {
  if (typeof birthday !== "string" || Number.isNaN(today.getTime())) {
    return null;
  }

  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(birthday.slice(0, 10));
  if (!match) return null;

  const [, yearText, monthText, dayText] = match;
  const birthYear = Number(yearText);
  const birthMonth = Number(monthText);
  const birthDay = Number(dayText);
  const parsedBirthday = new Date(
    Date.UTC(birthYear, birthMonth - 1, birthDay),
  );

  if (
    parsedBirthday.getUTCFullYear() !== birthYear ||
    parsedBirthday.getUTCMonth() !== birthMonth - 1 ||
    parsedBirthday.getUTCDate() !== birthDay
  ) {
    return null;
  }

  let age = today.getUTCFullYear() - birthYear;
  if (
    today.getUTCMonth() + 1 < birthMonth ||
    (today.getUTCMonth() + 1 === birthMonth &&
      today.getUTCDate() < birthDay)
  ) {
    age -= 1;
  }

  return age < 0 ? null : age;
}
