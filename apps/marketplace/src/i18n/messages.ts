export type Dictionary = Readonly<Record<string, string>>;
export type Substitutions = Readonly<Record<string, string | number>>;

export function phraseKey(text: string): string {
  return text.trim().replace(/\s+/gu, " ");
}

export function lookup(dictionary: Dictionary, key: string): string | undefined {
  if (!Object.hasOwn(dictionary, key)) return;
  const value = dictionary[key];
  if (!value.trim()) return;
  const placeholders = (phrase: string) => [...phrase.matchAll(/\{[\w-]+\}/gu)].map(([token]) => token).sort().join(" ");
  return placeholders(key) === placeholders(value) ? value : undefined;
}

export function interpolate(message: string, values: Substitutions = {}): string {
  return message.replace(/\{([a-zA-Z][\w-]*)\}/gu, (placeholder, key: string) =>
    Object.hasOwn(values, key) ? String(values[key]) : placeholder);
}

export function translated(dictionary: Dictionary, phrase: string, values?: Substitutions): string {
  const key = phraseKey(phrase);
  return interpolate(lookup(dictionary, key) ?? key, values);
}
