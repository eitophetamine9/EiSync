import { NextResponse, type NextRequest } from 'next/server';
import { getCurrentUser } from '@/lib/auth/session';
import { isDatabaseConfigured, queryDb } from '@/lib/db/pool';

export async function DELETE(
  _request: NextRequest,
  context: { params: Promise<{ id: string }> },
) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: 'Authentication required' }, { status: 401 });
  }

  if (!isDatabaseConfigured()) {
    return NextResponse.json({ error: 'Database not configured' }, { status: 503 });
  }

  const { id } = await context.params;
  await queryDb(
    `DELETE FROM public.vibe_presets WHERE id = $1 AND user_id = $2`,
    [id, user.id],
  );

  return NextResponse.json({ deleted: true });
}
