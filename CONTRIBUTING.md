# Contributing to Domain Valuation SaaS

First off, thank you for considering contributing to Domain Valuation SaaS! 🎉

## How Can I Contribute?

### Reporting Bugs

Before creating bug reports, please check the existing issues to avoid duplicates.

When you create a bug report, include as many details as possible:

- **Use a clear and descriptive title**
- **Describe the exact steps to reproduce the problem**
- **Provide specific examples**
- **Describe the behavior you observed and what you expected**
- **Include screenshots if applicable**
- **Include your environment details** (OS, Node.js version, browser)

### Suggesting Enhancements

Enhancement suggestions are tracked as GitHub issues. When creating an enhancement suggestion, include:

- **Use a clear and descriptive title**
- **Provide a detailed description of the suggested enhancement**
- **Explain why this enhancement would be useful**
- **List any alternative solutions you've considered**

### Pull Requests

1. Fork the repo and create your branch from `main`
2. If you've added code that should be tested, add tests
3. Ensure the test suite passes
4. Make sure your code lints
5. Issue that pull request!

## Development Setup

1. Follow the [QUICKSTART.md](QUICKSTART.md) guide
2. Create a branch for your feature: `git checkout -b feature/my-new-feature`
3. Make your changes
4. Test thoroughly
5. Commit your changes: `git commit -am 'Add some feature'`
6. Push to the branch: `git push origin feature/my-new-feature`
7. Submit a pull request

## Coding Standards

### TypeScript

- Use TypeScript for all new code
- Follow the existing code style
- Use meaningful variable names
- Add comments for complex logic
- Use types instead of `any` where possible

### React/Next.js

- Use functional components with hooks
- Keep components small and focused
- Use Server Components where appropriate
- Follow Next.js App Router conventions

### Database

- All migrations must be reversible
- Include both up and down migrations
- Test migrations on a separate database first
- Document any breaking changes

### Commit Messages

- Use the present tense ("Add feature" not "Added feature")
- Use the imperative mood ("Move cursor to..." not "Moves cursor to...")
- Limit the first line to 72 characters
- Reference issues and pull requests liberally

Examples:
```
feat: Add domain bulk upload feature
fix: Resolve coin deduction race condition
docs: Update setup guide with troubleshooting
refactor: Simplify domain validation logic
test: Add unit tests for feature extraction
```

## Project Structure

```
/workspace
├── app/              # Next.js pages and API routes
├── components/       # React components
├── lib/             # Utilities and configurations
├── supabase/        # Database migrations
└── scripts/         # Utility scripts
```

## Running Tests

```bash
# Run all tests
npm test

# Run specific test file
npm test -- domain.test.ts

# Run with coverage
npm test -- --coverage
```

## Code Review Process

1. At least one maintainer must approve the PR
2. All CI checks must pass
3. Code must follow project standards
4. Changes must be well-documented

## What We're Looking For

### High Priority
- Bug fixes
- Performance improvements
- Security enhancements
- Documentation improvements
- Test coverage

### Medium Priority
- New features (discuss in an issue first)
- UI/UX improvements
- Code refactoring
- Accessibility improvements

### Please Avoid
- Large refactors without discussion
- Breaking changes without migration path
- Features without tests
- Undocumented code

## Getting Help

- Read the [README.md](README.md)
- Check [SETUP_GUIDE.md](SETUP_GUIDE.md)
- Review [ARCHITECTURE.md](ARCHITECTURE.md)
- Ask in GitHub Discussions
- Join our community chat (if available)

## Recognition

Contributors will be:
- Listed in the README
- Credited in release notes
- Recognized in our community

## Code of Conduct

### Our Pledge

We are committed to making participation in this project a harassment-free experience for everyone.

### Our Standards

Examples of behavior that contributes to a positive environment:

- Using welcoming and inclusive language
- Being respectful of differing viewpoints
- Gracefully accepting constructive criticism
- Focusing on what is best for the community
- Showing empathy towards other community members

Examples of unacceptable behavior:

- Trolling, insulting/derogatory comments, and personal attacks
- Public or private harassment
- Publishing others' private information without permission
- Other conduct which could reasonably be considered inappropriate

### Enforcement

Instances of abusive, harassing, or otherwise unacceptable behavior may be reported by contacting the project team. All complaints will be reviewed and investigated promptly and fairly.

## License

By contributing, you agree that your contributions will be licensed under the MIT License.

## Questions?

Don't hesitate to ask! You can:
- Open an issue with the question label
- Reach out to the maintainers
- Ask in GitHub Discussions

---

Thank you for contributing! 🚀
