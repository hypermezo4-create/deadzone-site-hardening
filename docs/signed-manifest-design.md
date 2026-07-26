# Future signed manifest design

This phase does not deploy signing keys. It defines a safe path for a future signed release manifest.

## Proposed envelope

```json
{
  "payload": { "schemaVersion": "1.0.0", "releases": [] },
  "signature": {
    "algorithm": "Ed25519",
    "keyId": "deadzone-release-2027-01",
    "createdAt": "2027-01-01T00:00:00Z",
    "value": "base64url-signature"
  }
}
```

## Canonicalization

Use RFC 8785 JSON Canonicalization Scheme before signing. Never sign a pretty-printed or runtime-order-dependent JSON string.

## Key handling

- private key remains in a dedicated secret manager or isolated signing worker;
- website and clients receive only pinned public keys/key IDs;
- rotate keys with an overlap period;
- publish revocation metadata separately;
- do not expose signing capability to the public web runtime.

## Verification policy

Clients verify schema version, key ID, signature, generation time, and freshness before trusting release files. A valid signature does not replace SHA256 file verification; both are required.
