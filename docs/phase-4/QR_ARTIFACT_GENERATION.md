# QR Artifact Generation

The API uses exact `qrcode` 1.5.4, an MIT-licensed stable Node library, because the repository had no QR encoder and custom encoding is prohibited. It supports standards-compliant SVG and PNG without a generic image-processing framework. The dependency is runtime-scoped to `@medar/api`, pinned through the strict workspace catalog, and reviewed by lockfile, peer, and vulnerability gates.

Authenticated `qr_source.manage` endpoints generate artifacts on demand from the server-built canonical URL only. Callers may select only width 128-1024 and margin 0-8; error correction is fixed to `M`. SVG output is rejected if it contains script, `foreignObject`, event handlers, or external/data references. No payload, host, redirect, colors, markup, file name, or error-correction value is caller-controlled.

Responses use server-generated UUID-based filenames, attachment disposition, exact MIME type, `nosniff`, and `no-store`; SVG adds `default-src 'none'; sandbox`. The artifact is never persisted and generation does not modify the source. PNG is included because the selected library provides it directly without Sharp or another new image dependency.
