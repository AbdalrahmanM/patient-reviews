# Conditional Comment Policy

The approved Version 1 policy is structured data, not executable JSON:

- trigger scope: any rating;
- operator: less than or equal;
- threshold: 3;
- effect: require the designated free-text question;
- validation: at least 4 Unicode words, at least 20 normalized characters, and at most 1000 characters.

The target must be a free-text question in the same version. Database checks preserve the numeric policy and a deferred constraint trigger preserves same-version targeting. Readiness rejects a missing or mistyped target.

This policy defines survey content and later submission validation. Phase 4A does not accept patient responses or create follow-up cases.
