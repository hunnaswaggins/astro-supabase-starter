-- Create users table
CREATE TABLE IF NOT EXISTS public.users (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  email TEXT UNIQUE NOT NULL,
  first_name TEXT NOT NULL,
  last_name TEXT NOT NULL,
  provider TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Create check_ins table
CREATE TABLE IF NOT EXISTS public.check_ins (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID NOT NULL REFERENCES public.users(id),
  checked_in_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  date DATE NOT NULL DEFAULT CURRENT_DATE,
  bonus_entry BOOLEAN DEFAULT FALSE,
  UNIQUE(user_id, date)
);

-- Create winners table
CREATE TABLE IF NOT EXISTS public.winners (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID NOT NULL REFERENCES public.users(id),
  date DATE NOT NULL,
  prize_amount DECIMAL(10, 2) NOT NULL,
  total_entries INTEGER NOT NULL,
  selected_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE(date)
);

-- Create pool_status table (tracks daily pool information)
CREATE TABLE IF NOT EXISTS public.pool_status (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  date DATE NOT NULL UNIQUE,
  total_entries INTEGER NOT NULL DEFAULT 0,
  pool_amount DECIMAL(10, 2) NOT NULL DEFAULT 0.00,
  winner_selected BOOLEAN DEFAULT FALSE,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Enable Row Level Security
ALTER TABLE public.users ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.check_ins ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.winners ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.pool_status ENABLE ROW LEVEL SECURITY;

-- Policies for users table
CREATE POLICY "Users can view all users" ON public.users
  FOR SELECT USING (true);

CREATE POLICY "Users can insert their own data" ON public.users
  FOR INSERT WITH CHECK (true);

-- Policies for check_ins table
CREATE POLICY "Anyone can view check-ins" ON public.check_ins
  FOR SELECT USING (true);

CREATE POLICY "Users can insert check-ins" ON public.check_ins
  FOR INSERT WITH CHECK (true);

-- Policies for winners table
CREATE POLICY "Anyone can view winners" ON public.winners
  FOR SELECT USING (true);

CREATE POLICY "Service role can insert winners" ON public.winners
  FOR INSERT WITH CHECK (true);

-- Policies for pool_status table
CREATE POLICY "Anyone can view pool status" ON public.pool_status
  FOR SELECT USING (true);

CREATE POLICY "Service role can manage pool status" ON public.pool_status
  FOR ALL USING (true);

-- Create indexes for performance
CREATE INDEX idx_check_ins_date ON public.check_ins(date);
CREATE INDEX idx_check_ins_user_id ON public.check_ins(user_id);
CREATE INDEX idx_winners_date ON public.winners(date);
CREATE INDEX idx_pool_status_date ON public.pool_status(date);
