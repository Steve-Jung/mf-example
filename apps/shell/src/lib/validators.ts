export const formatPhone = (phone?: string): string => {
  if (!phone) return '';
  const idLength = phone.startsWith('02') ? 2 : 3;
  const regex = new RegExp(`^(\\d{${idLength}})(\\d{3,4}?)(\\d{4})$`);
  return phone.replace(/[^0-9]/g, '').replace(regex, '$1-$2-$3');
};

export const formatPhoneNumber = (phone: string): string => {
  return phone.replace('+82 ', '0').replace(/-/g, '');
};

export const validatePhone = (phone?: string): boolean => {
  if (!phone) return false;
  const numeric = phone.replace(/[^0-9]/g, '');
  return /^01([0|1|6|7|8|9])([0-9]{3,4})([0-9]{4})$/.test(numeric);
};

export const removeHyphen = (phone: string) => phone.replace(/-/g, '');

export const validateEmail = (email?: string): boolean => {
  if (!email) return false;
  return /^[a-zA-Z0-9._-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,4}$/.test(email);
};

export const regexpEnterHtml = (str: string) => str?.replaceAll('\n', '<br />');
