export const excerpt = (text = "", length) =>
  text.length > length ? `${text.slice(0, length)}…` : text;

export const initials = (name) => name.slice(0, 2).toUpperCase();

export const capitalise = (text) => text[0].toUpperCase() + text.slice(1);
