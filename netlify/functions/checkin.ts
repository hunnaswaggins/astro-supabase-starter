import type { Context } from '@netlify/functions';
import { createClient } from '@supabase/supabase-js';

const supabase = createClient(
  process.env.SUPABASE_DATABASE_URL!,
  process.env.SUPABASE_ANON_KEY!
);

export default async (req: Request, context: Context) => {
  if (req.method !== 'POST') {
    return new Response(JSON.stringify({ error: 'Method not allowed' }), {
      status: 405,
      headers: { 'Content-Type': 'application/json' },
    });
  }

  try {
    const { userId, bonusEntry = false } = await req.json();
    
    if (!userId) {
      return new Response(JSON.stringify({ error: 'User ID required' }), {
        status: 400,
        headers: { 'Content-Type': 'application/json' },
      });
    }

    const today = new Date().toISOString().split('T')[0];

    const { data: existingCheckIn, error: checkError } = await supabase
      .from('check_ins')
      .select('*')
      .eq('user_id', userId)
      .eq('date', today)
      .maybeSingle();

    if (checkError && checkError.code !== 'PGRST116') {
      throw checkError;
    }

    if (existingCheckIn && !bonusEntry) {
      return new Response(
        JSON.stringify({ error: 'Already checked in today' }),
        { status: 400, headers: { 'Content-Type': 'application/json' } }
      );
    }

    const { data: checkIn, error: insertError } = await supabase
      .from('check_ins')
      .insert({
        user_id: userId,
        date: today,
        bonus_entry: bonusEntry,
      })
      .select()
      .single();

    if (insertError) throw insertError;

    const { count } = await supabase
      .from('check_ins')
      .select('*', { count: 'exact', head: true })
      .eq('date', today);

    const totalEntries = count || 0;
    const poolAmount = totalEntries * 0.02;

    const { error: poolError } = await supabase
      .from('pool_status')
      .upsert({
        date: today,
        total_entries: totalEntries,
        pool_amount: poolAmount,
        updated_at: new Date().toISOString(),
      });

    if (poolError) throw poolError;

    return new Response(
      JSON.stringify({
        success: true,
        checkIn,
        totalEntries,
        poolAmount,
      }),
      { status: 200, headers: { 'Content-Type': 'application/json' } }
    );
  } catch (error) {
    console.error('Check-in error:', error);
    return new Response(
      JSON.stringify({ error: 'Failed to check in' }),
      { status: 500, headers: { 'Content-Type': 'application/json' } }
    );
  }
};
