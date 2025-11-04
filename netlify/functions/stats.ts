import type { Context } from '@netlify/functions';
import { createClient } from '@supabase/supabase-js';

const supabase = createClient(
  process.env.SUPABASE_DATABASE_URL!,
  process.env.SUPABASE_ANON_KEY!
);

export default async (req: Request, context: Context) => {
  if (req.method !== 'GET') {
    return new Response(JSON.stringify({ error: 'Method not allowed' }), {
      status: 405,
      headers: { 'Content-Type': 'application/json' },
    });
  }

  try {
    const today = new Date().toISOString().split('T')[0];

    const { count } = await supabase
      .from('check_ins')
      .select('*', { count: 'exact', head: true })
      .eq('date', today);

    const totalCheckIns = count || 0;
    const poolAmount = totalCheckIns * 0.02;

    const { data: latestWinner, error: winnerError } = await supabase
      .from('winners')
      .select(`
        date,
        prize_amount,
        users:user_id (
          first_name,
          last_name
        )
      `)
      .order('date', { ascending: false })
      .limit(1)
      .maybeSingle();

    const { data: previousWinners, error: prevWinnersError } = await supabase
      .from('winners')
      .select(`
        date,
        prize_amount,
        users:user_id (
          first_name,
          last_name
        )
      `)
      .order('date', { ascending: false })
      .limit(10);

    return new Response(
      JSON.stringify({
        totalCheckIns,
        poolAmount: poolAmount.toFixed(2),
        latestWinner: latestWinner
          ? {
              firstName: (latestWinner.users as any)?.first_name,
              lastInitial: (latestWinner.users as any)?.last_name?.charAt(0),
              prizeAmount: latestWinner.prize_amount,
              date: latestWinner.date,
            }
          : null,
        previousWinners: previousWinners?.map((w) => ({
          firstName: (w.users as any)?.first_name,
          lastInitial: (w.users as any)?.last_name?.charAt(0),
          prizeAmount: w.prize_amount,
          date: w.date,
        })) || [],
      }),
      { status: 200, headers: { 'Content-Type': 'application/json' } }
    );
  } catch (error) {
    console.error('Stats fetch error:', error);
    return new Response(
      JSON.stringify({ error: 'Failed to fetch stats' }),
      { status: 500, headers: { 'Content-Type': 'application/json' } }
    );
  }
};
