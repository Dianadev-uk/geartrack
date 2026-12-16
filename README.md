# GearTrack — Department Equipment Loan Manager

GearTrack is an internal web application for college department staff who lend shared equipment to students and faculty. Staff can find equipment, check it out, record returns and see which active loans are overdue.

## Repository Structure

```text
geartrack/
├── index.html          # Application entry point & HTML skeleton
├── css/
│   ├── main.css        # Global CSS reset, variables, & responsive dashboard layout
│   └── components.css  # Component-specific styles (cards, badges, buttons)
├── js/
│   ├── app.js          # Main UI controller & DOM rendering logic
│   └── dataService.js  # Data abstraction layer (localStorage engine)
├── docs/               # Architecture decision records
├── README.md           # Project documentation & onboarding guide
└── backlog.md          # Prioritised task backlog
```

## Architecture & Style Guide

### 1. Data Access Architectural Rule

**All data retrieval and persistence must go through `js/dataService.js`.**
UI components and controller files (`app.js`) must **never** access `localStorage` directly. All data access functions return Promises/async responses to emulate a real asynchronous backend API.

```javascript
// Correct usage in components/controllers:
import { dataService } from './dataService.js';

const equipment = await dataService.getEquipment();
```

### 2. JavaScript Style Standards

- **ES modules** — Use native JavaScript imports and exports with `type="module"` in HTML.
- **Variable declarations** — Default to `const`. Use `let` only when reassignment is required. Avoid `var`.
- **Naming conventions**
  - Use `camelCase` for variables, properties and functions, such as `getLoans`.
  - Use `PascalCase` for constructors or component files, such as `EquipmentList.js`.
  - Use `kebab-case` for CSS classes and IDs, such as `.equipment-card` and `#active-loans-list`.
- **Safe DOM rendering** — Build elements with `createElement()` and render dynamic values as plain text with `textContent`. Keep user-provided values out of HTML strings to prevent DOM-based XSS.

## Running with VS Code Live Server

1. Clone or download the repository and open its folder in VS Code.
2. Install the **Live Server** extension from the Extensions view.
3. In the Explorer, right-click `index.html` and select **Open with Live Server**. GearTrack opens in your browser at a local HTTP address.

Use the Live Server address to load the app's native JavaScript modules over HTTP.

## Implemented Features

| Ticket | Feature |
| --- | --- |
| GT-101 | Check out available equipment through a modal form. |
| GT-102 | Filter equipment by categories generated from the inventory. |
| GT-103 | Render equipment and loan details safely as plain text. |
| GT-104 | Mark loans as returned and make the equipment available again. |
| GT-105 | Highlight overdue active loans and show an overdue count. |
| GT-106 | Search by name or ID with a short debounce and combine search with the category filter. |

See the [feature backlog](backlog.md) for ticket descriptions and acceptance criteria.

## Data Storage

GearTrack saves equipment and loan records in this browser's `localStorage` for the Live Server address. Records persist across page reloads. When the site has no stored data, `dataService.js` loads sample equipment and loans. Clearing site data for that address removes saved changes and restores the sample records on the next load.

## Architecture Decision Records

- [ADR-001 — Safe rendering of equipment and loan data](docs/adr-001-safe-rendering.md)
- [ADR-002 — Save loans and equipment together](docs/adr-002-loan-and-equipment-persistence.md)
- [ADR-003 — Compare overdue loans by local calendar date](docs/adr-003-overdue-loan-calendar-dates.md)

## Known Limitations

- Simultaneous changes from separate tabs can overwrite each other.
- Overdue status recalculates on render. A page left open past midnight reflects the new date on its next render.
- Malformed stored data can prevent the app from loading or rendering correctly.
- Screen-reader behaviour has not been verified.
