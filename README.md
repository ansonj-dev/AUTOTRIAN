# AUTOTRAIN 🛡️

**Advanced Threat Intelligence & Automated Enforcement for Reddit Moderators**

Built for the Reddit Mod Tools Hackathon 2026 | Category: Best New Mod Tool

---

## 🎯 What is AUTOTRAIN?

AUTOTRAIN is a comprehensive moderation app that provides Reddit moderators with:

- **🔍 Real-time Threat Intelligence** - Automatic risk scoring for every user who posts or comments
- **⚠️ Graduated Strike System** - Warning → Strike 1 → Strike 2 → Auto-ban with customizable messages
- **📊 Behavioral Analytics** - Detect spam waves, posting velocity spikes, and coordinated attacks
- **👁️ User Watchlist** - Monitor suspicious users with elevated tracking
- **📈 Mod Dashboard** - Interactive custom post showing alerts, strikes, and risk profiles
- **🤖 Fully Automated** - Works in the background with zero manual configuration needed

---

## 🚀 Quick Start

### Prerequisites

1. **Node.js 18+** installed
2. **Devvit CLI** installed: `npm install -g devvit`
3. **Reddit account** with moderator permissions on a test subreddit

### Installation

```bash
# 1. Login to Devvit
devvit login

# 2. Navigate to project directory
cd AUTOTRIAN

# 3. Install dependencies
npm install

# 4. Upload to Reddit
devvit upload

# 5. Install on your subreddit
devvit install autotrain r/yoursubreddit

# 6. Watch logs (optional)
devvit logs --subreddit r/yoursubreddit
```

---

## 📋 Features

### 1. **Automatic Risk Profiling**
Every user who posts or comments is automatically scored 0-100 based on:
- Account age (new accounts = higher risk)
- Karma distribution (low karma = higher risk)
- Username patterns (generated usernames = higher risk)
- Existing strikes in your subreddit
- Watchlist status
- Posting velocity anomalies

### 2. **Strike System**
Right-click any post or comment → **"⚠️ Issue Strike (AUTOTRAIN)"**
- Automatically sends modmail to user explaining the violation
- Tracks strikes per user per subreddit
- Configurable auto-ban on Strike 3
- Full strike history logged in Redis

### 3. **Anomaly Detection**
Background scheduler runs every 5 minutes to detect:
- Spam waves (5+ high-risk events in 30 minutes)
- Posting velocity spikes (10+ posts in 1 hour)
- Coordinated attacks
- Creates mod-only alert posts when detected

### 4. **Watchlist**
Right-click any post or comment → **"👁️ Add to Watchlist (AUTOTRAIN)"**
- Elevates monitoring for suspicious users
- All future posts/comments flagged immediately
- Easy toggle on/off

### 5. **Risk Profile Viewer**
Right-click any post or comment → **"🔍 View Risk Profile (AUTOTRAIN)"**
- Shows risk score, account age, karma, strikes, flags
- Instant visibility into user threat level

### 6. **Mod Dashboard**
Create via subreddit menu → **"📊 Create AUTOTRAIN Dashboard"**
- Interactive custom post showing:
  - Recent high-risk alerts
  - Strike history
  - Watchlist users
- Pin it for your mod team to access

---

## ⚙️ Configuration

After installation, configure AUTOTRAIN in your subreddit settings:

| Setting | Description | Default |
|---------|-------------|---------|
| **Strike 1 Message** | Modmail sent to user on first strike | Warning message |
| **Strike 2 Message** | Modmail sent to user on second strike | Final warning |
| **Auto-ban on Strike 3** | Automatically ban user after 3 strikes | `true` |
| **Risk Score Threshold** | Minimum score to flag user (0-100) | `65` |
| **Anomaly Detection** | Enable background spam wave detection | `true` |
| **Alert Flair** | Flair text for anomaly alert posts | `🚨 AUTOTRAIN ALERT` |

---

## 🏗️ Architecture

### Tech Stack
- **Platform**: Reddit Devvit (Deno-based serverless)
- **Language**: TypeScript
- **Storage**: Redis KV (provided by Devvit)
- **Runtime**: Reddit's infrastructure (no external dependencies)

### Data Storage (Redis Keys)

```
autotrain:profile:{username}        → User risk profile (cached 1 hour)
autotrain:strikes:{username}        → Strike count per user
autotrain:strikelog:{username}      → Full strike history
autotrain:watchlist:{username}      → Watchlist flag
autotrain:velocity:{username}       → Recent post timestamps (24h)
autotrain:velocity_alert:{username} → Velocity spike flag (1h)
autotrain:alerts:{subreddit}        → Recent high-risk alerts (50 max)
autotrain:banned:{username}         → Ban tracking
```

### Event Flow

```
User posts/comments
    ↓
PostSubmit/CommentSubmit trigger fires
    ↓
scoreUser() calculates risk profile
    ↓
If risk ≥ threshold → add to alerts queue
    ↓
Store velocity data for anomaly detection
    ↓
Background scheduler (every 5 min) checks for spam waves
    ↓
If anomaly detected → create mod alert post
```

---

## 🧪 Testing Checklist

- [ ] Create post as test user → verify profile cached in Redis
- [ ] Use "Issue Strike" menu → verify modmail sent
- [ ] Issue 3 strikes → verify auto-ban fires
- [ ] Add user to watchlist → verify profile flag updates
- [ ] Post 10 times in 1 hour → verify velocity alert stored
- [ ] Wait 5 minutes → verify anomaly scan runs
- [ ] Create dashboard → verify custom post renders
- [ ] View Risk Profile → verify toast shows correct data

---

## 📦 Project Structure

```
AUTOTRIAN/
├── devvit.yaml           # App manifest & permissions
├── package.json          # Dependencies & scripts
├── tsconfig.json         # TypeScript configuration
├── README.md             # This file
└── src/
    ├── main.ts           # Entry point & app registration
    ├── settings.ts       # Mod-configurable settings
    ├── risk.ts           # Risk scoring engine
    ├── triggers.ts       # Event triggers (PostSubmit, CommentSubmit, ModAction)
    ├── menu.ts           # Context menu actions (Strike, Watchlist, Profile)
    ├── scheduler.ts      # Background anomaly detection
    └── dashboard.ts      # Custom post dashboard UI
```

---

## 🏆 Why AUTOTRAIN Wins

| Judging Criteria | How AUTOTRAIN Delivers |
|------------------|------------------------|
| **Community Impact** | Solves mod burnout with automated threat detection & graduated enforcement |
| **Innovation** | First Devvit app combining risk scoring, strike system, and anomaly detection |
| **Polish** | Full settings UI, auto-modmail, interactive dashboard, zero manual setup |
| **Reliability** | All state in Devvit Redis, no external dependencies, works at any scale |
| **Moderator Appeal** | Addresses top mod pain points: threat intel, graduated enforcement, behavioral context |

---

## 📝 License

MIT License - Built for Reddit Mod Tools Hackathon 2026

---

## 🤝 Contributing

This is a hackathon submission. For issues or suggestions, please open an issue on the repository.

---

**Built with ❤️ for Reddit moderators everywhere**
