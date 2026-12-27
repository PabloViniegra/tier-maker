export type ActionFailure = { ok: false; error: string }

export const SESSION_EXPIRED: ActionFailure = {
  ok: false,
  error: 'Not authenticated. Sign in again to continue.',
}

// Next.js masks messages thrown by Server Actions in production, so expected
// failures arrive as values and anything thrown falls back to a fixed message.
export async function unwrapAction<T extends { ok: true }>(
  action: Promise<T | ActionFailure>,
  fallback: string
): Promise<T> {
  const result = await action.catch(
    (): ActionFailure => ({ ok: false, error: fallback })
  )
  if (!result.ok) throw new Error(result.error)
  return result
}
