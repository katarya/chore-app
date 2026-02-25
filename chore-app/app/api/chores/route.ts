import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { getChoresForDate, getAllChores, createChore } from '@/lib/db';

export async function GET(req: NextRequest) {
  const session = await getServerSession(authOptions);
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const { searchParams } = new URL(req.url);
  const date = searchParams.get('date');

  if (date) {
    const chores = getChoresForDate(date);
    return NextResponse.json(chores);
  }

  // Admin: return all chores
  if ((session.user as { role: string }).role !== 'admin') {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
  }
  const chores = getAllChores();
  return NextResponse.json(chores);
}

export async function POST(req: NextRequest) {
  const session = await getServerSession(authOptions);
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  if ((session.user as { role: string }).role !== 'admin') {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
  }

  const body = await req.json();
  const { title, description, assigned_user_id, start_date, end_date } = body;

  if (!title || !start_date) {
    return NextResponse.json({ error: 'title and start_date are required' }, { status: 400 });
  }

  const result = createChore({
    title,
    description,
    assigned_user_id: assigned_user_id || undefined,
    start_date,
    end_date: end_date || undefined,
    created_by: Number((session.user as { id: string }).id),
  });

  return NextResponse.json({ id: result.lastInsertRowid }, { status: 201 });
}
