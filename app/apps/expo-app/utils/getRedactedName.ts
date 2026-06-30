export const getRedactedName = (name?: string | null) => {
  if (!name) return "Ukendt";

  const names = name.trim().split(" ");

  const firstName = names[0];
  const lastNameInitial = names[names.length - 1][0];

  return `${firstName} ${lastNameInitial}.`;
};