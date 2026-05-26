# AUTOTRAIN Installation Guide

Complete step-by-step guide to install and deploy AUTOTRAIN to Reddit.

---

## Prerequisites

Before you begin, ensure you have:

1. **Node.js 18 or higher** installed
   - Check: `node --version`
   - Download: https://nodejs.org/

2. **npm** (comes with Node.js)
   - Check: `npm --version`

3. **Reddit account** with moderator permissions on at least one subreddit
   - Create a test subreddit if needed: https://www.reddit.com/subreddits/create

4. **Git** (optional, for version control)
   - Check: `git --version`

---

## Step 1: Install Devvit CLI

Open your terminal and run:

```bash
npm install -g devvit
```

Verify installation:

```bash
devvit --version
```

You should see the Devvit version number (e.g., `0.10.x` or higher).

---

## Step 2: Login to Devvit

Authenticate with your Reddit account:

```bash
devvit login
```

This will:
1. Open your browser
2. Ask you to authorize the Devvit CLI
3. Redirect back to confirm login

You should see: `✓ Logged in as u/yourusername`

---

## Step 3: Navigate to Project Directory

```bash
cd c:\Users\johnj\Desktop\AUTOTRIAN
```

Or wherever you cloned/downloaded the AUTOTRAIN project.

---

## Step 4: Install Dependencies

```bash
npm install
```

This installs the Devvit SDK and TypeScript dependencies.

---

## Step 5: Build the Project (Optional)

While Devvit handles building automatically, you can test the build:

```bash
npm run build
```

This compiles TypeScript to JavaScript and validates your code.

---

## Step 6: Test Locally (Playtest)

Before uploading to Reddit, test locally:

```bash
devvit playtest r/yoursubreddit
```

Replace `r/yoursubreddit` with your test subreddit name.

This opens a local development environment where you can:
- Test triggers
- Try menu actions
- View logs in real-time

Press `Ctrl+C` to stop playtest mode.

---

## Step 7: Upload to Reddit

Upload your app to Reddit's Developer Platform:

```bash
devvit upload
```

You'll see:
```
✓ App uploaded successfully
✓ App ID: autotrain
✓ Version: 1.0.0
```

---

## Step 8: Install on Your Subreddit

Install AUTOTRAIN on your subreddit:

```bash
devvit install autotrain r/yoursubreddit
```

Replace `r/yoursubreddit` with your actual subreddit name.

You'll see:
```
✓ App installed on r/yoursubreddit
✓ Visit https://reddit.com/r/yoursubreddit/about/apps to configure
```

---

## Step 9: Configure Settings

1. Go to your subreddit: `https://reddit.com/r/yoursubreddit`
2. Navigate to **Mod Tools** → **Apps** → **AUTOTRAIN**
3. Click **Settings**
4. Configure:
   - Strike messages
   - Auto-ban threshold
   - Risk score threshold
   - Anomaly detection settings
5. Click **Save**

---

## Step 10: Create Dashboard (Optional)

As a moderator on your subreddit:

1. Go to your subreddit
2. Click the **"..."** menu (subreddit actions)
3. Select **"📊 Create AUTOTRAIN Dashboard"**
4. Pin the dashboard post for easy access

---

## Step 11: Monitor Logs

Watch real-time logs to verify everything is working:

```bash
devvit logs autotrain --subreddit r/yoursubreddit
```

You'll see:
- User risk scoring events
- Strike issuance
- Anomaly detection runs
- Any errors

Press `Ctrl+C` to stop watching logs.

---

## Verification Checklist

Test that AUTOTRAIN is working correctly:

- [ ] Create a test post → Check logs for risk scoring
- [ ] Right-click a post → See AUTOTRAIN menu actions
- [ ] Issue a strike → Verify modmail sent
- [ ] Add user to watchlist → Verify toast confirmation
- [ ] View risk profile → See user score and flags
- [ ] Wait 5 minutes → Check logs for anomaly scan
- [ ] Create dashboard → Verify custom post renders

---

## Troubleshooting

### "Command not found: devvit"

**Solution:** Devvit CLI not installed or not in PATH.

```bash
npm install -g devvit
```

If still not working, try:
```bash
npx devvit login
```

### "Not logged in"

**Solution:** Run `devvit login` and authorize in browser.

### "Permission denied"

**Solution:** Ensure you're a moderator on the subreddit.

### "App already installed"

**Solution:** Uninstall first:
```bash
devvit uninstall autotrain r/yoursubreddit
```

Then reinstall.

### "Build errors"

**Solution:** Check TypeScript errors:
```bash
npm run build
```

Fix any compilation errors before uploading.

### "Redis errors in logs"

**Solution:** Redis is managed by Devvit. If you see Redis errors, it's likely a temporary issue. Wait a few minutes and try again.

### "Triggers not firing"

**Solution:** 
1. Check logs: `devvit logs autotrain --subreddit r/yoursubreddit`
2. Verify app is installed: `devvit list r/yoursubreddit`
3. Try reinstalling the app

---

## Updating AUTOTRAIN

To update after making code changes:

```bash
# 1. Increment version in devvit.yaml
# version: 1.0.1

# 2. Upload new version
devvit upload

# 3. Update on subreddit
devvit install autotrain r/yoursubreddit --upgrade
```

---

## Uninstalling

To remove AUTOTRAIN from a subreddit:

```bash
devvit uninstall autotrain r/yoursubreddit
```

**Note:** This will delete all stored data (strikes, watchlist, alerts) for that subreddit.

---

## Publishing to App Directory

Once tested and ready for public use:

```bash
devvit publish
```

This submits AUTOTRAIN to Reddit's App Directory for other moderators to discover and install.

---

## Support

For issues or questions:

1. Check logs: `devvit logs autotrain --subreddit r/yoursubreddit`
2. Review Devvit documentation: https://developers.reddit.com/docs
3. Open an issue on the GitHub repository

---

## Next Steps

- Configure strike messages to match your community's tone
- Adjust risk score threshold based on your subreddit's needs
- Monitor the dashboard regularly
- Share feedback with the development team

**Happy moderating! 🛡️**
