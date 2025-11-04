import type { Context } from '@netlify/functions';
import { createClient } from '@supabase/supabase-js';

const supabase = createClient(
  process.env.SUPABASE_DATABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!
);

export default async (req: Request, context: Context) => {
  if (req.method !== 'POST') {
    return new Response(JSON.stringify({ error: 'Method not allowed' }), {
      status: 405,
      headers: { 'Content-Type': 'application/json' },
    });
  }

  try {
    const today = new Date().toISOString().split('T')[0];

    const { data: poolStatus } = await supabase
      .from('pool_status')
      .select('*')
      .eq('date', today)
      .single();

    if (!poolStatus || poolStatus.winner_selected) {
      return new Response(
        JSON.stringify({ error: 'Winner already selected or no entries' }),
        { status: 400, headers: { 'Content-Type': 'application/json' } }
      );
    }

    const { data: checkIns, error: checkInsError } = await supabase
      .from('check_ins')
      .select('user_id')
      .eq('date', today);

    if (checkInsError || !checkIns || checkIns.length === 0) {
      return new Response(
        JSON.stringify({ error: 'No entries found for today' }),
        { status: 400, headers: { 'Content-Type': 'application/json' } }
      );
    }

    const randomIndex = Math.floor(Math.random() * checkIns.length);
    const winnerId = checkIns[randomIndex].user_id;

    const { data: winner, error: winnerInsertError } = await supabase
      .from('winners')
      .insert({
        user_id: winnerId,
        date: today,
        prize_amount: poolStatus.pool_amount,
        total_entries: poolStatus.total_entries,
      })
      .select(`
        *,
        users:user_id (
          first_name,
          last_name
        )
      `)
      .single();

    if (winnerInsertError) throw winnerInsertError;

    await supabase
      .from('pool_status')
      .update({ winner_selected: true })
      .eq('date', today);

    return new Response(
      JSON.stringify({
        success: true,
        winner: {
          firstName: winner.users.first_name,
          lastInitial: winner.users.last_name.charAt(0),
          prizeAmount: winner.prize_amount,
          date: winner.date,
        },
      }),
      { status: 200, headers: { 'Content-Type': 'application/json' } }
    );
  } catch (error) {
    console.error('Winner selection error:', error);
    return new Response(
      JSON.stringify({ error: 'Failed to select winner' }),
      { status: 500, headers: { 'Content-Type': 'application/json' } }
    );
  }
};
