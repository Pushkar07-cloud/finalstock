# Inventory Lifecycle Classification System (Category Ranges)

## Category lifecycle ranges (min–max days)

| Category     | min_days | max_days |
|--------------|----------|----------|
| Fashion      | 30       | 90       |
| FMCG         | 90       | 180      |
| Electronics  | 180      | 365      |
| Furniture    | 180      | 365      |
| Industrial   | 540      | 720      |

## Status stages (strict)

Let \(mid = min\_days + 0.5 \times (max\_days - min\_days)\).

- **Active**: days_unsold < min_days
- **Slow Moving**: min_days ≤ days_unsold < mid
- **At Risk**: mid ≤ days_unsold ≤ max_days
- **Dead Stock**: days_unsold > max_days

## Lifecycle progress (0–100%)

\[
progress = \frac{days\_unsold - min\_days}{max\_days - min\_days}
\]

- If days_unsold < min_days → progress = 0
- Clamp progress to \([0, 1]\)
- **0%**: just entered slow-moving stage
- **100%**: reached deadstock threshold (max_days)

## UI expectations

- Status tag colors:
  - Active (green)
  - Slow Moving (yellow)
  - At Risk (orange)
  - Dead Stock (red)
- Lifecycle line: `Lifecycle: min–max days (Category)`
- Show progress bar/percentage
