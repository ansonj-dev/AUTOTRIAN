# AUTOTRAIN Testing Guide

Comprehensive testing procedures to verify all features work correctly.

---

## Test Environment Setup

### 1. Create Test Subreddit

1. Go to https://reddit.com/subreddits/create
2. Create a private test subreddit (e.g., `r/autotraintest`)
3. Make it private to avoid public visibility during testing

### 2. Create Test Accounts

Create 2-3 test Reddit accounts with different characteristics:

- **TestUser1**: New account (<7 days old)
- **TestUser2**: Older account with low karma
- **TestUser3**: Normal account with moderate karma

### 3. Install AUTOTRAIN

```bash
devvit install autotrain r/autotraintest
```

### 4. Open Log Viewer

In a separate terminal, watch logs:

```bash
devvit logs autotrain --subreddit r/autotraintest
```

---

## Feature Testing

### Test 1: Risk Scoring on Post Submit

**Objective:** Verify users are automatically scored when posting

**Steps:**
1. Log in as TestUser1 (new account)
2. Create a post in r/autotraintest
3. Check logs for risk scoring event

**Expected Result:**
```
AUTOTRAIN: Scored u/TestUser1 - Risk: 70/100 - Flags: NEW_ACCOUNT_<7D, LOW_KARMA
```

**Pass Criteria:**
- [ ] Log shows risk scoring event
- [ ] Risk score is calculated (0-100)
- [ ] Flags are appropriate for account characteristics

---

### Test 2: Risk Scoring on Comment Submit

**Objective:** Verify users are scored when commenting

**Steps:**
1. Log in as TestUser2
2. Comment on any post in r/autotraintest
3. Check logs for risk scoring event

**Expected Result:**
```
AUTOTRAIN: Scored u/TestUser2 - Risk: 55/100 - Flags: LOW_KARMA
```

**Pass Criteria:**
- [ ] Log shows risk scoring event
- [ ] Comment triggers scoring (not just posts)

---

### Test 3: High-Risk Alert Generation

**Objective:** Verify high-risk users are added to alerts queue

**Steps:**
1. Set risk threshold to 50 in settings
2. Post as TestUser1 (should have risk >50)
3. Check Redis or dashboard for alert

**Expected Result:**
- Alert appears in dashboard "Alerts" tab
- Alert shows username, score, and flags

**Pass Criteria:**
- [ ] High-risk user added to alerts
- [ ] Alert visible in dashboard
- [ ] Alert contains correct data

---

### Test 4: Issue Strike (Strike 1)

**Objective:** Verify strike system works correctly

**Steps:**
1. As moderator, find a post by TestUser1
2. Right-click → "⚠️ Issue Strike (AUTOTRAIN)"
3. Fill form:
   - Rule: "Spam"
   - Note: "Test strike"
4. Submit

**Expected Result:**
- Toast: "⚠️ Strike 1 issued to u/TestUser1"
- Modmail sent to TestUser1
- Strike logged in Redis

**Pass Criteria:**
- [ ] Toast confirmation appears
- [ ] Modmail received by user
- [ ] Strike count incremented
- [ ] Strike logged with details

---

### Test 5: Issue Strike (Strike 2)

**Objective:** Verify second strike uses different message

**Steps:**
1. Issue another strike to TestUser1
2. Check modmail

**Expected Result:**
- Toast: "⚠️ Strike 2 issued to u/TestUser1"
- Modmail contains "FINAL WARNING" message

**Pass Criteria:**
- [ ] Strike 2 message different from Strike 1
- [ ] Warning tone escalated

---

### Test 6: Auto-Ban on Strike 3

**Objective:** Verify auto-ban triggers on third strike

**Steps:**
1. Ensure "Auto-ban on Strike 3" is enabled in settings
2. Issue third strike to TestUser1

**Expected Result:**
- Toast: "⛔ u/TestUser1 auto-banned after Strike 3"
- User banned from subreddit
- Ban reason: "AUTOTRAIN: 3 strikes - accumulated rule violations"

**Pass Criteria:**
- [ ] User automatically banned
- [ ] Ban reason includes strike count
- [ ] Toast confirms auto-ban

---

### Test 7: Watchlist Add/Remove

**Objective:** Verify watchlist toggle works

**Steps:**
1. Right-click a post by TestUser2
2. Select "👁️ Watchlist (AUTOTRAIN)"
3. Check toast
4. Click again to remove

**Expected Result:**
- First click: "👁️ u/TestUser2 added to watchlist"
- Second click: "👁️ u/TestUser2 removed from watchlist"

**Pass Criteria:**
- [ ] Watchlist toggle works
- [ ] Toast confirms action
- [ ] User's risk profile updated

---

### Test 8: View Risk Profile

**Objective:** Verify risk profile viewer shows correct data

**Steps:**
1. Right-click a post by TestUser1
2. Select "🔍 Risk Profile (AUTOTRAIN)"

**Expected Result:**
Toast displays:
```
u/TestUser1
🔴 HIGH RISK (75/100)
Strikes: 3 | Age: 2d
Flags: NEW_ACCOUNT_<3D, LOW_KARMA, HAS_3_STRIKES
```

**Pass Criteria:**
- [ ] Risk score displayed
- [ ] Account age shown
- [ ] Strike count correct
- [ ] Flags listed

---

### Test 9: Velocity Spike Detection

**Objective:** Verify posting velocity tracking works

**Steps:**
1. Set velocity threshold to 5 in settings
2. As TestUser3, create 6 posts rapidly (within 1 hour)
3. Check logs

**Expected Result:**
```
AUTOTRAIN: Velocity spike detected for u/TestUser3 - 6 posts in 1 hour
```

**Pass Criteria:**
- [ ] Velocity tracked per user
- [ ] Alert triggered at threshold
- [ ] Velocity flag added to risk profile

---

### Test 10: Anomaly Detection (Spam Wave)

**Objective:** Verify background scheduler detects spam waves

**Steps:**
1. Set anomaly threshold to 3 in settings
2. Create 4 high-risk events (posts from new accounts)
3. Wait 5 minutes for scheduler to run
4. Check subreddit for alert post

**Expected Result:**
- Alert post created: "[AUTOTRAIN] 🚨 Anomaly Detected: 4 high-risk events in 30 minutes"
- Post is distinguished and locked
- Post lists flagged users

**Pass Criteria:**
- [ ] Scheduler runs every 5 minutes
- [ ] Anomaly detected when threshold exceeded
- [ ] Alert post created automatically
- [ ] Post is mod-only (locked)

---

### Test 11: Dashboard Creation

**Objective:** Verify dashboard post can be created

**Steps:**
1. As moderator, go to subreddit
2. Click "..." menu → "📊 Create AUTOTRAIN Dashboard"

**Expected Result:**
- Dashboard post created
- Post shows AUTOTRAIN UI
- Toast: "✅ Dashboard created! Consider pinning it for your mod team."

**Pass Criteria:**
- [ ] Dashboard post created
- [ ] Custom UI renders correctly
- [ ] Post is distinguished

---

### Test 12: Dashboard Alerts Tab

**Objective:** Verify dashboard shows recent alerts

**Steps:**
1. Open dashboard post
2. Ensure "Alerts" tab is active
3. Check for recent high-risk events

**Expected Result:**
- List of recent high-risk users
- Each alert shows: username, score, flags, timestamp
- Empty state if no alerts: "All Clear"

**Pass Criteria:**
- [ ] Alerts displayed correctly
- [ ] Data matches Redis alerts queue
- [ ] Timestamps formatted properly

---

### Test 13: Dashboard Refresh

**Objective:** Verify dashboard can be refreshed

**Steps:**
1. Open dashboard
2. Click refresh button (top right)
3. Verify data updates

**Expected Result:**
- Loading indicator appears briefly
- Data refreshes from Redis
- New alerts appear if any

**Pass Criteria:**
- [ ] Refresh button works
- [ ] Data updates without page reload

---

### Test 14: Clear Strikes

**Objective:** Verify strikes can be cleared

**Steps:**
1. Right-click a post by TestUser1 (who has 3 strikes)
2. Select "🔄 Clear Strikes (AUTOTRAIN)"

**Expected Result:**
- Toast: "🔄 All strikes cleared for u/TestUser1"
- Strike count reset to 0
- Risk profile updated

**Pass Criteria:**
- [ ] Strikes cleared
- [ ] Risk score recalculated
- [ ] Toast confirmation

---

### Test 15: Settings Configuration

**Objective:** Verify all settings can be configured

**Steps:**
1. Go to Mod Tools → Apps → AUTOTRAIN → Settings
2. Modify each setting:
   - Strike messages
   - Auto-ban toggle
   - Risk threshold
   - Anomaly detection
3. Save

**Expected Result:**
- All settings save successfully
- Changes reflected in app behavior

**Pass Criteria:**
- [ ] All settings editable
- [ ] Changes persist after save
- [ ] App behavior updates accordingly

---

### Test 16: Ban Tracking

**Objective:** Verify manual bans are tracked

**Steps:**
1. Manually ban TestUser2 via Reddit mod tools
2. Check logs

**Expected Result:**
```
AUTOTRAIN: Manual ban tracked for u/TestUser2
```

**Pass Criteria:**
- [ ] ModAction trigger fires
- [ ] Ban tracked in Redis
- [ ] User profile updated

---

### Test 17: Username Pattern Detection

**Objective:** Verify generated username patterns are flagged

**Steps:**
1. Create test account with pattern: "HappyDog1234"
2. Post in subreddit
3. Check risk profile

**Expected Result:**
- Flag: "GENERATED_USERNAME"
- Risk score increased by 10 points

**Pass Criteria:**
- [ ] Pattern detected
- [ ] Flag added to profile
- [ ] Risk score adjusted

---

### Test 18: Karma Analysis

**Objective:** Verify karma-based risk factors

**Steps:**
1. Test with accounts having:
   - Very low karma (<10)
   - Zero comment karma but high post karma
   - Negative karma
2. Check risk profiles

**Expected Result:**
- Low karma: +25 risk points, flag "VERY_LOW_KARMA"
- Zero comment karma: +15 risk points, flag "ZERO_COMMENT_KARMA"
- Negative karma: +30 risk points, flag "NEGATIVE_KARMA"

**Pass Criteria:**
- [ ] Karma analyzed correctly
- [ ] Appropriate flags added
- [ ] Risk scores adjusted

---

### Test 19: Account Age Analysis

**Objective:** Verify account age risk factors

**Steps:**
1. Test with accounts of different ages:
   - <3 days old
   - <7 days old
   - <30 days old
   - >90 days old
2. Check risk profiles

**Expected Result:**
- <3 days: +40 risk, flag "NEW_ACCOUNT_<3D"
- <7 days: +30 risk, flag "NEW_ACCOUNT_<7D"
- <30 days: +20 risk, flag "NEW_ACCOUNT_<30D"
- >90 days: minimal risk increase

**Pass Criteria:**
- [ ] Account age calculated correctly
- [ ] Risk scores scale with age
- [ ] Flags appropriate

---

### Test 20: Cache Behavior

**Objective:** Verify risk profiles are cached

**Steps:**
1. Score a user (triggers API call)
2. Score same user again within 1 hour
3. Check logs

**Expected Result:**
- First call: API request to Reddit
- Second call: Cached profile returned
- Log: "Using cached profile for u/TestUser1"

**Pass Criteria:**
- [ ] Profiles cached for 1 hour
- [ ] Cache reduces API calls
- [ ] Cache invalidated on strike/watchlist changes

---

## Performance Testing

### Test 21: High Volume Posts

**Objective:** Verify app handles high post volume

**Steps:**
1. Create 50 posts rapidly
2. Monitor logs for errors
3. Check Redis for data integrity

**Expected Result:**
- All posts scored successfully
- No errors in logs
- Redis data consistent

**Pass Criteria:**
- [ ] No errors under load
- [ ] All events processed
- [ ] Performance acceptable

---

### Test 22: Scheduler Reliability

**Objective:** Verify scheduler runs consistently

**Steps:**
1. Monitor logs for 30 minutes
2. Count scheduler runs

**Expected Result:**
- Scheduler runs every 5 minutes
- 6 runs in 30 minutes

**Pass Criteria:**
- [ ] Scheduler runs on schedule
- [ ] No missed runs
- [ ] No errors

---

## Edge Cases

### Test 23: Deleted User

**Objective:** Verify app handles deleted users gracefully

**Steps:**
1. Try to issue strike to [deleted] user
2. Check for errors

**Expected Result:**
- Toast: "❌ Could not find user"
- No errors in logs

**Pass Criteria:**
- [ ] Graceful error handling
- [ ] No crashes

---

### Test 24: AutoModerator Posts

**Objective:** Verify AutoModerator is ignored

**Steps:**
1. Create AutoModerator post
2. Check logs

**Expected Result:**
- No risk scoring for AutoModerator
- Log: "Skipping AutoModerator"

**Pass Criteria:**
- [ ] AutoModerator ignored
- [ ] No unnecessary processing

---

## Test Summary Template

```
AUTOTRAIN Test Results
Date: ___________
Tester: ___________
Subreddit: r/___________

Core Features:
[ ] Risk Scoring (Posts)
[ ] Risk Scoring (Comments)
[ ] Strike System (1, 2, 3)
[ ] Auto-Ban
[ ] Watchlist
[ ] Risk Profile Viewer
[ ] Dashboard Creation
[ ] Anomaly Detection

Menu Actions:
[ ] Issue Strike
[ ] Toggle Watchlist
[ ] View Risk Profile
[ ] Clear Strikes

Background Jobs:
[ ] Anomaly Scan (every 5 min)
[ ] Daily Cleanup

Settings:
[ ] All settings configurable
[ ] Changes persist

Edge Cases:
[ ] Deleted users handled
[ ] AutoModerator ignored
[ ] High volume handled

Overall Status: PASS / FAIL
Notes: ___________
```

---

## Automated Testing (Future)

For production deployment, consider implementing:

- Unit tests for risk scoring logic
- Integration tests for Redis operations
- End-to-end tests for full workflows
- Load testing for high-traffic subreddits

---

**Testing complete! 🎉**
