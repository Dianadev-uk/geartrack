# ADR-003 — Compare overdue loans by local calendar date

Date: 16 December 2026
Status: Accepted
Related ticket: GT-105

## Context

Checkout stores the return date as a calendar date in YYYY-MM-DD format.
Staff can return equipment throughout its due date. A loan becomes overdue
when its due date precedes today's date in the browser's local time zone.

## Options considered

1. Compare timestamps produced by parsing the stored date. JavaScript
   interprets ISO date-only strings as UTC, so the comparison would need
   explicit handling of the local day boundary.
2. Format today using local year, month and day values and compare the
   zero-padded date strings directly. This matches the stored format.

## Decision

Use the browser's local date to build today's YYYY-MM-DD string once per
render. Compare each active loan's due date with it using a strict
earlier-than comparison. Use the same result to apply the card styling,
show the Overdue text and increment the summary count.

## Consequences

Loans due today stay current for the full local day. Overdue status is
derived on render. Checkout and return already refresh the loan panel, so
new loans are evaluated immediately and returned loans leave the count.
An idle page reflects a date change at the next render. Browsers in
different time zones can show different results near midnight.
