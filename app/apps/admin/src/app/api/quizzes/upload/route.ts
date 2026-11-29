import { NextRequest, NextResponse } from 'next/server';
import { randomUUID } from 'crypto';
import { createClient } from '@supabase/supabase-js';
import { adminGuard } from '@/lib/adminAuth';

const BUCKET = 'quiz-images';
const MAX_BYTES = 5 * 1024 * 1024; // 5 MB

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseServiceKey = process.env.SUPABASE_SECRET_KEY || process.env.SUPABASE_SERVICE_ROLE_KEY;
if (!supabaseUrl || !supabaseServiceKey) throw new Error('Missing Supabase environment variables');
const sb = createClient(supabaseUrl, supabaseServiceKey);

const EXT: Record<string, string> = {
  'image/png': 'png',
  'image/jpeg': 'jpg',
  'image/webp': 'webp',
  'image/gif': 'gif'
};

export async function POST(req: NextRequest) {
  const denied = await adminGuard();
  if (denied) return denied;
  try {
    const form = await req.formData();
    const file = form.get('file');
    if (!(file instanceof File)) return NextResponse.json({ error: 'Ingen fil' }, { status: 400 });
    if (!file.type.startsWith('image/')) return NextResponse.json({ error: 'Filen skal være et billede' }, { status: 400 });
    if (file.size > MAX_BYTES) return NextResponse.json({ error: 'Billedet må højst være 5 MB' }, { status: 400 });

    const ext = EXT[file.type] ?? 'bin';
    const key = `${randomUUID()}.${ext}`;
    const bytes = Buffer.from(await file.arrayBuffer());

    const { error } = await sb.storage.from(BUCKET).upload(key, bytes, { contentType: file.type, upsert: false });
    if (error) return NextResponse.json({ error: error.message }, { status: 500 });

    const { data } = sb.storage.from(BUCKET).getPublicUrl(key);
    return NextResponse.json({ success: true, data: { url: data.publicUrl } });
  } catch (e) {
    console.error('API Error (quiz image upload):', e);
    return NextResponse.json({ error: e instanceof Error ? e.message : 'Internal server error' }, { status: 500 });
  }
}
