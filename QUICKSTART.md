# AUTOTRAIN Quick Start Guide

Get AUTOTRAIN running in under 5 minutes.

---

## ⚡ Super Quick Start

```bash
# 1. Install Devvit CLI
npm install -g devvit

# 2. Login to Reddit
devvit login

# 3. Navigate to project
cd c:\Users\johnj\Desktop\AUTOTRIAN

# 4. Install dependencies
npm install

# 5. Upload to Reddit
devvit upload

# 6. Install on your subreddit
devvit install autotrain r/yoursubreddit

# 7. Done! 🎉
```

---

## 🎯 First Steps After Installation

### 1. Configure Settings (Optional)

Visit: `https://reddit.com/r/yoursubreddit/about/apps`

Customize:
- Strike messages
- Auto-ban threshold
- Risk score threshold

### 2. Create Dashboard

As a moderator:
1. Go to your subreddit
2. Click "..." menu
3. Select "📊 Create AUTOTRAIN Dashboard"
4. Pin the post

### 3. Test Features

**Test Risk Scoring:**
- Create a post (or have someone else post)
- Watch logs: `devvit logs autotrain --subreddit r/yoursubreddit`
- See: "User scored - Risk: XX/100"

**Test Strike System:**
- Right-click any post
- Select "⚠️ Issue Strike (AUTOTRAIN)"
- Fill form and submit
- Check modmail

**Test Risk Profile:**
- Right-click any post
- Select "🔍 Risk Profile (AUTOTRAIN)"
- See instant risk score

---

## 🔍 Verify Installation

Run this checklist:

```bash
# Check Devvit version
devvit --version

# Check if app is uploaded
devvit list

# Check if app is installed on subreddit
devvit list r/yoursubreddit

# Watch logs
devvit logs autotrain --subreddit r/yoursubreddit
```

Expected output:
```
✓ autotrain v1.0.0 uploaded
✓ autotrain installed on r/yoursubreddit
✓ Logs streaming...
```

---

## 🚨 Troubleshooting

### "Command not found: devvit"

```bash
npm install -g devvit
```

### "Not logged in"

```bash
devvit login
```

### "Permission denied"

Make sure you're a moderator on the subreddit.

### "Build errors"

```bash
npm run build
```

Fix any TypeScript errors shown.

---

## 📚 Next Steps

- Read [README.md](README.md) for full feature list
- See [TESTING.md](TESTING.md) for comprehensive testing
- Check [ARCHITECTURE.md](ARCHITECTURE.md) for technical details

---

## 🎉 You're Ready!

AUTOTRAIN is now protecting your community.

**What happens automatically:**
- ✅ Every post/comment is risk-scored
- ✅ High-risk users are flagged
- ✅ Anomaly detection runs every 5 minutes
- ✅ All data is cached for performance

**What you can do:**
- ⚠️ Issue strikes via context menu
- 👁️ Add users to watchlist
- 🔍 View risk profiles instantly
- 📊 Monitor dashboard for alerts

---

**Need help?** Check the documentation or open an issue.

**Happy moderating! 🛡️**
