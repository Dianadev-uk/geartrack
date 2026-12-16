# ADR-002: Save loans and equipment together

Date: 15 December 2026
Status: Accepted
Related ticket: GT-104

## Context

Checkout and return each change a loan and its equipment. Returned loans
remain in storage as history. The previous checkout implementation used
two localStorage writes and attempted a rollback if the second failed.
That rollback required another storage operation, which could also fail.

## Options considered

1. Keep the two keys for writes and use rollback for both checkout and
   return. This preserves the storage layout and leaves a failure window
   between the two writes.
2. Store both lists under one key. Each checkout or return can then save
   both changes with a single localStorage write.

## Decision

Read the combined record when it exists. Otherwise read the existing
equipment and loan keys, including any records created by earlier versions.
The first successful checkout or return writes both lists to the combined
record. Subsequent operations use that record. The dashboard refreshes
after the service confirms the write.

## Consequences

A failed write leaves the last saved state intact. Checkout and return
both rewrite the full record. The original keys remain as the pre-upgrade
data and are no longer updated. One write keeps the paired changes together
but cannot prevent competing changes from separate tabs overwriting each other.
