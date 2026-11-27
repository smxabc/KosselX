const nonPublicSuffixes = new Set(["home", "internal", "lan", "local", "localdomain", "localhost", "onion"]);

export function isExternalHttpsUrl(value: string): boolean {
  if (!/^https:\/\/[a-z0-9.-]+(?::[0-9]+)?(?:[/?#]|$)/i.test(value) || /[\s\\]/u.test(value)) return false;
  try {
    const url = new URL(value);
    const names = url.hostname.replace(/\.$/, "").split(".");
    const suffix = names.at(-1) ?? "";
    return (
      url.protocol === "https:" &&
      !url.username &&
      !url.password &&
      names.length > 1 &&
      names.every((name) => /^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?$/.test(name)) &&
      /^[a-z]/.test(suffix) &&
      !nonPublicSuffixes.has(suffix)
    );
  } catch {
    return false;
  }
}
