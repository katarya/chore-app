import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { getAllUsers, getActiveUsers, createUser } from '@/lib/db';
import bcrypt from 'bcryptjs';

export async function GET(req: NextRequest) {
  const session = await getServerSession(authOptions);
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const { searchParams } = new URL(req.url);
  const activeOnly = searchParams.get('active') === 'true';

  if ((session.user as { role: string }).role !== 'admin' && !activeOnly) {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
  }

  const users = activeOnly ? getActiveUsers() : getAllUsers();
  return NextResponse.json(users);
}

export async function POST(req: NextRequest) {
  const session = await getServerSession(authOptions);
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  if ((session.user as { role: string }).role !== 'admin') {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
  }

  const body = await req.json();
  const { username, password, display_name, role } = body;

  if (!username || !password || !display_name) {
    return NextResponse.json({ error: 'username, password, and display_name are required' }, { status: 400 });
  }

  const passwordHash = await bcrypt.hash(password, 10);

  try {
    const result = createUser(username, passwordHash, display_name, role ?? 'user');
    return NextResponse.json({ id: result.lastInsertRowid }, { status: 201 });
  } catch {
    return NextResponse.json({ error: 'Username already exists' }, { status: 409 });
  }
}
