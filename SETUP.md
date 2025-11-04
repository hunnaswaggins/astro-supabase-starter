# Daily Check-In Pool Setup Instructions

## Overview
This application is a daily check-in pool where users can sign in with Google or Facebook, check in daily to enter a pool, and win prizes. A winner is automatically selected at 7:30 PM CST each day.

## Features Implemented
- OAuth authentication with Google and Facebook via Supabase
- Daily check-in system with video/picture ad integration
- Countdown timer to 7:30 PM CST drawing time
- Automatic winner selection after 90-second drawing period
- Display of current pool amount (users × $0.02)
- Last night's winner display
- Previous winners dropdown list
- Share with friend for bonus entry
- Horizontal scrolling ad banner at the top

## Setup Steps

### 1. Supabase Configuration

#### Run Database Migrations
The database schema has been created in `/supabase/migrations/20250104000000_checkin_schema.sql`. You need to:

1. Run the migration in your Supabase project:
   - Go to Supabase Dashboard → SQL Editor
   - Copy the contents of the migration file
   - Execute the SQL

2. Configure OAuth providers in Supabase:
   - Go to Authentication → Providers
   - Enable Google OAuth:
     - Add your Google Client ID and Secret
     - Set redirect URL to: `https://your-project.supabase.co/auth/v1/callback`
   - Enable Facebook OAuth:
     - Add your Facebook App ID and Secret
     - Set redirect URL to: `https://your-project.supabase.co/auth/v1/callback`

### 2. Environment Variables

Set the following environment variables in Netlify:

```
SUPABASE_DATABASE_URL=your_supabase_url
SUPABASE_ANON_KEY=your_supabase_anon_key
SUPABASE_SERVICE_ROLE_KEY=your_supabase_service_role_key
```

**Important**: The `SUPABASE_SERVICE_ROLE_KEY` is needed for the winner selection function to bypass Row Level Security.

### 3. OAuth Setup

#### Google OAuth
1. Go to [Google Cloud Console](https://console.cloud.google.com/)
2. Create a new project or select existing
3. Enable Google+ API
4. Create OAuth 2.0 credentials
5. Add authorized redirect URIs:
   - `https://your-project.supabase.co/auth/v1/callback`
   - `http://localhost:8888` (for local development)
6. Copy Client ID and Client Secret to Supabase

#### Facebook OAuth
1. Go to [Facebook Developers](https://developers.facebook.com/)
2. Create a new app or select existing
3. Add Facebook Login product
4. Add redirect URIs in Valid OAuth Redirect URIs:
   - `https://your-project.supabase.co/auth/v1/callback`
   - `http://localhost:8888` (for local development)
5. Copy App ID and App Secret to Supabase

### 4. Ad Images Setup

Create placeholder ad images in `/public/images/`:
- `ad1.jpg`, `ad2.jpg`, `ad3.jpg`, `ad4.jpg` - for the horizontal ad banner
- `ad-placeholder.jpg` - for the picture ad in check-in modal

Replace these with actual ad creative.

### 5. Automated Winner Selection

The winner selection is triggered by the frontend countdown timer. For production, you should set up a scheduled function:

**Option A: Netlify Scheduled Functions** (Recommended)
Create a scheduled function that runs at 7:31:30 PM CST daily to ensure winner selection happens even if no users are online.

**Option B: External Cron Job**
Set up a cron job to POST to `/.netlify/functions/select-winner` at 7:31:30 PM CST.

### 6. Testing Locally

```bash
# Install dependencies
npm install

# Start local development server with Netlify CLI
netlify dev
```

The site will be available at `http://localhost:8888`

### 7. Deployment

```bash
# Build the project
npm run build

# Deploy to Netlify
# (Handled automatically via git push if connected to Netlify)
```

## How It Works

### User Flow
1. User visits site and sees sign-in prompt
2. User signs in with Google or Facebook
3. User sees current pool stats and check-in button
4. User clicks check-in button → ad plays (30s video or picture if <30s until 7:30)
5. After ad completes, check-in is recorded
6. User can share with friend for bonus entry
7. At 7:30 PM CST, countdown switches to 90-second drawing period
8. After 90 seconds, winner is randomly selected from day's check-ins
9. Winner is displayed on page

### Technical Architecture
- **Frontend**: Astro with Tailwind CSS
- **Auth**: Supabase Auth with OAuth providers
- **Database**: Supabase PostgreSQL
- **Functions**: Netlify serverless functions
- **Hosting**: Netlify

### Database Tables
- `users` - User profiles from OAuth
- `check_ins` - Daily check-in records (one per user per day, plus bonus entries)
- `winners` - Historical winner records
- `pool_status` - Daily pool tracking

### API Endpoints
- `POST /.netlify/functions/checkin` - Record a check-in
- `POST /.netlify/functions/select-winner` - Select daily winner
- `GET /.netlify/functions/stats` - Get current stats and winner info

## Notes

- The pool amount is calculated as: (total check-ins × $0.02)
- Users can check in once per day, plus one bonus entry via share
- Winner selection is random from all check-ins for that day
- Countdown is based on CST timezone (America/Chicago)
- Ad display logic: video if >30s until 7:30, picture if <30s until 7:30

## Customization

- Pool amount per entry: Change the `0.02` value in the functions and components
- Drawing time: Change `19, 30, 0, 0` (7:30 PM) in Countdown.astro
- Drawing duration: Change `90000` (90 seconds) in Countdown.astro
- Ad duration: Change `30` seconds in CheckInPanel.astro
