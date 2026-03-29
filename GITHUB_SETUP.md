# GitHub Setup Instructions

## Quick Setup

1. **Create a new repository on GitHub**
   - Go to [github.com/new](https://github.com/new)
   - Repository name: `chat-app` (or your preferred name)
   - Description: "Real-time chat application with Socket.IO"
   - Choose **Public** or **Private**
   - **DO NOT** initialize with README, .gitignore, or license
   - Click **"Create repository"**

2. **Push your local repository to GitHub**

```bash
# Set the default branch name to main
git branch -M main

# Add your GitHub repository as remote
git remote add origin https://github.com/YOUR_USERNAME/YOUR_REPO_NAME.git

# Push to GitHub
git push -u origin main
```

3. **Verify the upload**
   - Refresh your GitHub repository page
   - You should see all your files including:
     - `render.yaml` (deployment config)
     - `DEPLOYMENT.md` (deployment guide)
     - `README.md` (project documentation)
     - `client/` and `server/` directories

## Next Steps

Once your repository is on GitHub, proceed to [DEPLOYMENT.md](DEPLOYMENT.md:1) for instructions on deploying to Render.

## Troubleshooting

### Authentication Required

If you get an authentication error, you have two options:

**Option 1: Personal Access Token (Recommended)**
1. Go to GitHub Settings → Developer settings → Personal access tokens → Tokens (classic)
2. Click "Generate new token (classic)"
3. Select scopes: `repo` (full control)
4. Generate and copy the token
5. Use the token as your password when pushing

**Option 2: SSH**
1. Generate SSH key: `ssh-keygen -t ed25519 -C "your_email@example.com"`
2. Add key to ssh-agent: `ssh-add ~/.ssh/id_ed25519`
3. Copy public key: `cat ~/.ssh/id_ed25519.pub`
4. Add to GitHub: Settings → SSH and GPG keys → New SSH key
5. Use SSH URL instead: `git remote set-url origin git@github.com:YOUR_USERNAME/YOUR_REPO_NAME.git`

### Repository Already Exists

If you already have a remote origin set:

```bash
# View current remote
git remote -v

# Change remote URL
git remote set-url origin https://github.com/YOUR_USERNAME/YOUR_REPO_NAME.git

# Or remove and re-add
git remote remove origin
git remote add origin https://github.com/YOUR_USERNAME/YOUR_REPO_NAME.git
```

## Repository Settings (Optional)

After pushing, configure these GitHub settings:

### Branch Protection
- Settings → Branches → Add rule
- Branch name pattern: `main`
- Enable "Require pull request reviews before merging" (for team projects)

### GitHub Actions (Optional CI/CD)
You can add a `.github/workflows/test.yml` to run tests on push:

```yaml
name: Tests
on: [push, pull_request]
jobs:
  test:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with:
          node-version: '22'
      - run: cd server && npm ci && npm test
```

### Secrets
If you need environment variables for GitHub Actions:
- Settings → Secrets and variables → Actions
- Add secrets as needed

## Ready to Deploy?

Once your code is on GitHub, follow the [DEPLOYMENT.md](DEPLOYMENT.md:1) guide to deploy to Render in minutes!
