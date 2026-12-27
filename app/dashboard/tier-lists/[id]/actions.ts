'use server'

import { revalidatePath } from 'next/cache'
import { and, eq } from 'drizzle-orm'
import { db } from '@/lib/db'
import { tierTemplates } from '@/lib/db/schema'
import { getSession } from '@/lib/session'
import { replaceTierRows } from '@/lib/db/tier-list-mutations'
import { revalidateExplore } from '@/lib/revalidate-explore'
import { SESSION_EXPIRED, type ActionFailure } from '@/lib/action-result'
import { z } from 'zod'
import {
  buildCatalogue,
  updateTierListPayloadSchema,
} from '@/lib/validators/tier-list'

export type UpdateTierListPayload = z.infer<typeof updateTierListPayloadSchema>

export async function updateTierListAction(
  id: string,
  payload: UpdateTierListPayload
): Promise<{ ok: true } | ActionFailure> {
  const session = await getSession()
  if (!session) return SESSION_EXPIRED

  const parsed = updateTierListPayloadSchema.safeParse(payload)
  if (!parsed.success) return { ok: false, error: 'Invalid payload' }

  const saved = await db.transaction(async (tx) => {
    const [updated] = await tx
      .update(tierTemplates)
      .set({
        sidebarItems: buildCatalogue(parsed.data.bankItems, parsed.data.rows),
        coverImageUrl: parsed.data.coverImageUrl ?? null,
      })
      .where(
        and(
          eq(tierTemplates.id, id),
          eq(tierTemplates.creatorId, session.user.id)
        )
      )
      .returning({ id: tierTemplates.id })

    if (!updated) return false

    await replaceTierRows(tx, id, parsed.data.rows)
    return true
  })
  if (!saved) return { ok: false, error: 'Tier list not found' }

  revalidatePath(`/dashboard/tier-lists/${id}`)
  revalidatePath('/dashboard')
  revalidateExplore()

  return { ok: true }
}
