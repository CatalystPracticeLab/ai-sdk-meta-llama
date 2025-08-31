# Publishing Instructions

## 🚀 Publishing to npm under @catalystlabs

### Prerequisites
1. npm account with access to @catalystlabs organization
2. GitHub repository created at: https://github.com/catalystlabs/ai-sdk-provider-meta-llama

### Step 1: Setup GitHub Repository

```bash
# Initialize git (if not already done)
git init

# Add remote
git remote add origin https://github.com/CatalystPracticeLab/ai-sdk-meta-llama.git

# Add all files
git add .

# Commit
git commit -m "Initial commit: Meta Llama provider for Vercel AI SDK"

# Rename branch to main
git branch -M main

# Push to GitHub
git push -u origin main
```

### Step 2: Build the Package

```bash
# Install dependencies
bun install

# Build the distribution files
bun build src/index.ts --outdir dist --target node

# Also build ESM version
bun build src/index.ts --outdir dist --target node --format esm --outfile dist/index.mjs

# Build TypeScript declarations
npx tsc --emitDeclarationOnly --declaration --declarationDir dist
```

### Step 3: Test Locally

```bash
# Test the package locally
npm pack

# This creates catalystlabs-ai-sdk-provider-meta-llama-0.1.0.tgz
# You can test it in another project:
# npm install ./path-to/catalystlabs-ai-sdk-provider-meta-llama-0.1.0.tgz
```

### Step 4: Login to npm

```bash
# Login to npm (if not already logged in)
npm login

# Verify you have access to @catalystlabs org
npm org ls @catalystlabs
```

### Step 5: Publish to npm

```bash
# Publish with public access (required for scoped packages)
npm publish --access public

# Or if you want to test with a beta tag first:
npm publish --access public --tag beta
```

### Step 6: Verify Publication

```bash
# Check if package is available
npm view @catalystlabs/ai-sdk-provider-meta-llama

# Install in a test project
npm install @catalystlabs/ai-sdk-provider-meta-llama
```

### Step 7: Submit PR to Vercel AI SDK

After publishing, submit a PR to add your provider to the Community Providers section:

1. Fork: https://github.com/vercel/ai
2. Add documentation similar to: `packages/openrouter/README.md`
3. Update the community providers list
4. Submit PR with title: "Add Meta Llama provider to community providers"

## 📦 Version Management

### Updating the Package

```bash
# Patch version (0.1.0 -> 0.1.1)
npm version patch

# Minor version (0.1.0 -> 0.2.0)
npm version minor

# Major version (0.1.0 -> 1.0.0)
npm version major

# Then rebuild and republish
bun run build
npm publish --access public
```

### Tags and Releases

```bash
# Create a git tag for the version
git tag v0.1.0
git push origin v0.1.0

# Create GitHub release
# Go to: https://github.com/catalystlabs/ai-sdk-provider-meta-llama/releases/new
```

## 🔧 Troubleshooting

### Common Issues

1. **403 Error on Publish**
   - Ensure you're logged in: `npm whoami`
   - Verify org access: `npm org ls @catalystlabs ccollier86`
   - Use `--access public` flag

2. **Package Name Conflicts**
   - The name `@catalystlabs/ai-sdk-provider-meta-llama` should be unique
   - Check availability: `npm view @catalystlabs/ai-sdk-provider-meta-llama`

3. **Build Errors**
   - Clear dist folder: `rm -rf dist`
   - Reinstall dependencies: `rm -rf node_modules && bun install`

## 📋 Checklist

Before publishing, ensure:

- [ ] All tests pass (`bun run test-real.ts`)
- [ ] README.md is complete and accurate
- [ ] LICENSE file is present
- [ ] package.json has correct metadata
- [ ] Version number is appropriate
- [ ] GitHub repository is set up
- [ ] .gitignore excludes sensitive files
- [ ] API key is not committed anywhere

## 🎉 After Publishing

1. **Announce the Package**
   - Post on Twitter/X
   - Share in Vercel AI Discord
   - Write a blog post

2. **Monitor Issues**
   - Watch GitHub issues
   - Respond to npm feedback
   - Track download statistics

3. **Maintain the Package**
   - Keep dependencies updated
   - Add new Llama models as they release
   - Fix bugs promptly
   - Respond to community PRs

## 📊 Analytics

Track your package performance:
- npm stats: https://www.npmjs.com/package/@catalystlabs/ai-sdk-provider-meta-llama
- GitHub insights: https://github.com/catalystlabs/ai-sdk-provider-meta-llama/insights
- npm downloads: https://www.npmtrends.com/@catalystlabs/ai-sdk-provider-meta-llama