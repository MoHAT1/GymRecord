/** "1.0.0 (1)": app version, then build number in brackets when there is one. */
export function formatVersion(version: string | undefined, build: string | number | undefined): string {
  const v = version && version.length > 0 ? version : '0.0.0';
  return build === undefined || build === '' ? v : `${v} (${build})`;
}
