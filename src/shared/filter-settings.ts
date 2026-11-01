/** 保存データは旧版や不正値もあり得るため、読み出し時は各項目を検証する。 */
export function asFilterSettings(value: unknown): Record<string, unknown> {
  return value !== null && typeof value === "object" && !Array.isArray(value)
    ? value as Record<string, unknown>
    : {};
}
