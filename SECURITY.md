# Security Policy

## Reporting a Vulnerability
Do **not** open a public GitHub issue for security vulnerabilities, exposed credentials, or exploit details.

Instead, report the issue privately to the repository maintainer with:
- Affected file(s) and component
- Reproduction steps or proof of concept
- Potential impact and suggested remediation

## Security Baseline
- Never commit API keys, tokens, or `.env` files (enforced by `gitleaks`).
- Validate all untrusted input at system boundaries and enforce authorization on the server.
- Audit all new dependencies for typosquatting and known CVEs (`osv-scanner`).
