export const getInitials = (name: string) => {
  const names = name.trim().split(" ");

  const firstNameInitial = names[0][0];
  const lastNameInitial = names[names.length - 1][0];
  
  return `${firstNameInitial}${lastNameInitial}`;
};