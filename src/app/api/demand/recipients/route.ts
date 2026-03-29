import { NextResponse } from 'next/server';
import { getSupabaseAdmin } from '@/lib/supabase';

export async function GET() {
  const supabase = getSupabaseAdmin();
  const { data, error } = await supabase
    .from('recipients')
    .select('id, name, address, neighborhood, household_size, vulnerability_score, location_lat, location_lng')
    .eq('is_active', true)
    .order('vulnerability_score', { ascending: false });

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ recipients: data ?? [] });
}
