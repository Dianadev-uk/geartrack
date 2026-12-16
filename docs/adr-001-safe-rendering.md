# ADR-001: Safe rendering of equipment and loan data

Date: 8 December 2026
Status: Accepted
Related ticket: GT-103

## Context

The starter renderer interpolated stored equipment and loan details into
HTML strings and assigned them to `innerHTML`. That asked the browser to
parse stored values as markup. A value containing an element with an
inline event handler could run JavaScript in the GearTrack page when the
event fired. This is a DOM-based cross-site scripting (XSS) risk.

## Options considered

1. Keep HTML templates and escape dynamic values for their HTML context.
   This keeps the templates compact, but every interpolated field needs
   the correct escaping for where it appears.
2. Build cards with DOM methods and assign dynamic values through
   `textContent`. This uses more lines of code and lets the browser display
   the values directly as text.

## Decision

Use `document.createElement()` to build cards and `textContent` for
equipment and loan details. Set the loan identifier through `dataset`
and apply status styling only for `available` and `loaned`. Keep the
existing CSS classes and read records through `dataService.js`.

## Consequences

HTML-like values appear as literal text in both lists. Card construction
is more verbose, and future fields should use the same text-rendering
pattern. The project author confirmed in manual browser tests that both
GT-103 payloads displayed literally in borrower and equipment fields
without triggering alerts.
