import { NextRequest, NextResponse } from 'next/server';
import { cookies } from 'next/headers';

const API_URL = process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:3000/api/v1';
const ADMIN_API_KEY = process.env.ADMIN_API_KEY ?? '';
const ADMIN_SESSION_VALUE = process.env.ADMIN_SESSION_SECRET ?? '';

async function handler(req: NextRequest, { params }: { params: Promise<{ path: string[] }> }) {
  // Verify admin session cookie (server-side only)
  const cookieStore = await cookies();
  const session = cookieStore.get('admin_session')?.value;
  if (!session || session !== ADMIN_SESSION_VALUE) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const { path } = await params;
  const subPath = path.join('/');
  const targetUrl = `${API_URL}/admin/${subPath}${req.nextUrl.search}`;

  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    'X-Admin-Key': ADMIN_API_KEY,
  };

  let body: string | undefined;
  if (req.method !== 'GET' && req.method !== 'HEAD') {
    body = await req.text();
  }

  const res = await fetch(targetUrl, {
    method: req.method,
    headers,
    body,
  });

  const data = await res.json().catch(() => ({}));
  return NextResponse.json(data, { status: res.status });
}

export { handler as GET, handler as POST, handler as PATCH, handler as DELETE };
