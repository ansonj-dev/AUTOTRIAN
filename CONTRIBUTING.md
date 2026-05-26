# Contributing to AUTOTRAIN

Thank you for your interest in contributing to AUTOTRAIN! This document provides guidelines for contributing to the project.

---

## Getting Started

1. **Fork the repository**
2. **Clone your fork:**
   ```bash
   git clone https://github.com/yourusername/autotrain.git
   cd autotrain
   ```
3. **Install dependencies:**
   ```bash
   npm install
   ```
4. **Create a branch:**
   ```bash
   git checkout -b feature/your-feature-name
   ```

---

## Development Workflow

### 1. Make Your Changes

- Follow the existing code style
- Use TypeScript strict mode
- Add comments for complex logic
- Keep functions focused and small

### 2. Test Your Changes

```bash
# Build the project
npm run build

# Test locally
devvit playtest r/yoursubreddit
```

See `TESTING.md` for comprehensive testing procedures.

### 3. Commit Your Changes

Use clear, descriptive commit messages:

```bash
git add .
git commit -m "feat: add cross-subreddit ban sharing"
```

**Commit Message Format:**
- `feat:` - New feature
- `fix:` - Bug fix
- `docs:` - Documentation changes
- `style:` - Code style changes (formatting, etc.)
- `refactor:` - Code refactoring
- `test:` - Adding or updating tests
- `chore:` - Maintenance tasks

### 4. Push and Create Pull Request

```bash
git push origin feature/your-feature-name
```

Then create a Pull Request on GitHub with:
- Clear description of changes
- Link to related issues
- Screenshots (if UI changes)
- Test results

---

## Code Style Guidelines

### TypeScript

```typescript
// ✅ Good
export async function scoreUser(
  username: string,
  reddit: RedditAPIClient,
  redis: RedisClient
): Promise<UserRiskProfile> {
  // Implementation
}

// ❌ Bad
export async function scoreUser(username, reddit, redis) {
  // Implementation
}
```

### Naming Conventions

- **Variables/Functions:** `camelCase`
- **Interfaces/Types:** `PascalCase`
- **Constants:** `UPPER_SNAKE_CASE`
- **Files:** `lowercase.ts`

### Comments

```typescript
/**
 * Score a user from 0-100 based on multiple risk factors
 * 
 * @param username - Reddit username to score
 * @param reddit - Reddit API client
 * @param redis - Redis client for caching
 * @returns User risk profile with score and flags
 */
export async function scoreUser(...) {
  // Implementation
}
```

---

## Project Structure

```
src/
├── main.ts          # Entry point - register all components
├── settings.ts      # App settings schema
├── risk.ts          # Risk scoring logic
├── triggers.ts      # Event handlers
├── menu.ts          # Context menu actions
├── scheduler.ts     # Background jobs
└── dashboard.ts     # Custom post UI
```

**Guidelines:**
- Keep files focused on single responsibility
- Extract shared logic into utility functions
- Avoid circular dependencies

---

## Adding New Features

### Example: Adding a New Risk Factor

1. **Update risk scoring logic** (`src/risk.ts`):

```typescript
// Add new flag
if (user.isVerified === false) {
  score += 5;
  flags.push('UNVERIFIED_EMAIL');
}
```

2. **Update documentation** (`ARCHITECTURE.md`):

```markdown
| Unverified Email | 5 | Account email not verified: +5 |
```

3. **Add tests** (future):

```typescript
it('should flag unverified email', async () => {
  const profile = await scoreUser('UnverifiedUser', mockReddit, mockRedis);
  expect(profile.flags).toContain('UNVERIFIED_EMAIL');
});
```

4. **Update README** if user-facing

---

## Testing Requirements

Before submitting a PR:

- [ ] Code builds without errors (`npm run build`)
- [ ] Tested locally with `devvit playtest`
- [ ] All existing features still work
- [ ] New features tested manually (see `TESTING.md`)
- [ ] Documentation updated

---

## Bug Reports

When reporting bugs, include:

1. **Description:** Clear description of the issue
2. **Steps to Reproduce:**
   ```
   1. Install AUTOTRAIN on r/testsubreddit
   2. Issue a strike to a user
   3. Observe error in logs
   ```
3. **Expected Behavior:** What should happen
4. **Actual Behavior:** What actually happens
5. **Logs:** Relevant error messages from `devvit logs`
6. **Environment:**
   - Devvit version: `devvit --version`
   - Node version: `node --version`
   - Subreddit size: (small/medium/large)

---

## Feature Requests

When requesting features, include:

1. **Use Case:** Why is this feature needed?
2. **Proposed Solution:** How should it work?
3. **Alternatives:** Other approaches considered
4. **Impact:** Who benefits from this feature?

---

## Code Review Process

All PRs will be reviewed for:

1. **Functionality:** Does it work as intended?
2. **Code Quality:** Is it readable and maintainable?
3. **Performance:** Does it scale?
4. **Security:** Are there any vulnerabilities?
5. **Documentation:** Is it properly documented?

**Review Timeline:**
- Initial review within 3-5 days
- Feedback provided via PR comments
- Approval required before merge

---

## Community Guidelines

- Be respectful and constructive
- Help others learn and grow
- Focus on the code, not the person
- Assume good intentions
- Follow Reddit's Developer Terms

---

## Questions?

- Open an issue for questions
- Check existing issues first
- Tag with `question` label

---

## License

By contributing, you agree that your contributions will be licensed under the MIT License.

---

**Thank you for contributing to AUTOTRAIN! 🛡️**
