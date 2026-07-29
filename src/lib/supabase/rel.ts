/** Narrow Supabase nested select payloads when Relationships aren't codegen'd yet. */
export function rel<T>(value: unknown): T {
  return value as T;
}
