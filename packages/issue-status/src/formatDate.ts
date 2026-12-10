const OPTIONS: Intl.DateTimeFormatOptions = {
  month: "long",
  day: "numeric",
  hour: "numeric",
  minute: "2-digit",
};

export const formatDate = (date: string, locale?: string) => {
  try {
    return new Intl.DateTimeFormat(locale, OPTIONS).format(new Date(date));
  } catch {
    // Unknown locale tag: fall back to the browser default.
    return new Intl.DateTimeFormat(undefined, OPTIONS).format(new Date(date));
  }
};
