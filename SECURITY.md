# Security Policy

## Supported Versions

Sessionux Mobile is currently in development. Security fixes target the protected `main` branch and the active `develop` branch until the first stable release.

## Reporting a Vulnerability

Do not report security vulnerabilities through public GitHub issues.

Report vulnerabilities privately to the maintainers. Until a dedicated address is published, open a private maintainer contact channel and include:

- affected version or commit
- reproduction steps
- impact assessment
- relevant logs with secrets redacted

## Security Scope

Security-sensitive Mobile areas include:

- private key generation and storage
- biometric-gated signing
- pairing QR validation
- signed unlock payload construction
- nonce and timestamp generation
- local binding storage
- mDNS discovery behavior
- network retry behavior

## Our Commitment

- We will acknowledge receipt within 48 hours.
- We will coordinate a fix before public disclosure.
- We will credit reporters when desired.
