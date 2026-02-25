import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { getCompletion, addCompletion, removeCompletion } from '@/lib/db';

export async function POST(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const session = await getServerSession(authOptions);
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const { id } = await params;
  const body = await req.json();
  const { date } = body;

  if (!date) return NextResponse.json({ error: 'date is required' }, { status: 400 });

  const choreId = Number(id);
  const userId = Number((session.user as { id: string }).id);

  const existing = getCompletion(choreId, date);
  if (existing) {
    removeCompletion(choreId, date);
    return NextResponse.json({ completed: false });
  } else {
    addCompletion(choreId, date, userId);
    return NextResponse.json({ completed: true });
  }
}
