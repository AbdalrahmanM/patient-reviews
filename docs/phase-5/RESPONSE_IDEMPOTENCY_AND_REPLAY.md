# Response Idempotency and Replay

The browser creates a random UUID v4 and reuses it only for retries of the same logical submission. The server stores its SHA-256 hash and a canonical payload digest under a unique constraint. Same key and digest returns the original acknowledgement; a changed digest returns `IDEMPOTENCY_CONFLICT`. Serializable persistence and the unique constraint ensure concurrent duplicates create at most one response.

Idempotency is not identity or authentication. Exact production duplicate windows, rate values, CAPTCHA, and abuse retention remain DEC-025.
