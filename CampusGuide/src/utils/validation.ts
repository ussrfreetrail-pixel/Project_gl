export const isNonBlank = (value: string): boolean => value.trim().length > 0;

export const isEmail = (value: string): boolean =>
  /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value.trim());

export const isPhone8 = (value: string): boolean => /^\d{8}$/.test(value.trim());

export const isIsoDate = (value: string): boolean =>
  /^\d{4}-\d{2}-\d{2}$/.test(value.trim());
