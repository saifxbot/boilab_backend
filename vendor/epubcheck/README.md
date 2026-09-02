# EPUBCheck runtime artifact

Do not commit an unreviewed random binary here.

Before enabling the validation worker, pin an approved EPUBCheck release/version in the build pipeline and place the verified runtime artifact in this directory. Record its version and checksum in deployment documentation.

The worker Docker image includes a Java runtime and ClamAV, but this bootstrap intentionally does not invent or bundle the EPUBCheck binary.
