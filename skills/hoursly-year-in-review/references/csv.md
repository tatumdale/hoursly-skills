# Read a personal export

Inspect the header and a few rows locally. Use UTF-8 comma, tab or semicolon separated data. Confirm a single person, local timezone, duration unit, date convention and the absence of subtotal rows. Filter team data first. Never upload the file to a converter. Use this minimal form for a single person.

```csv
date,client,project,hours
2026-02-01,Studio,Launch,1.5
2026-02-02,Studio,Launch,02:15:00
```

The reader ignores header case, spaces and punctuation. Use date, start date or work date. Default to YYYY-MM-DD. For known UK dates add `--date-format '%d/%m/%Y'` to both passes. Never guess ambiguous dates. Use one duration column. Seconds or duration_seconds take precedence, then minutes, then hours or duration (decimal hours, H:MM or H:MM:SS). Convert decimal commas, timestamps and unusual headers locally into a fresh working copy. For timestamps use timezone-aware differences, split at local midnight and clip to the requested period. Flag negative times, overlaps, repeated imports and outliers for review.

Optional columns include id, user_id, client, project, kind, tokens and runs. Use unique IDs. Identical recurring IDs count once. Without IDs check duplicates manually. A blank client becomes Unassigned. Projects count distinct client and project pairs. Disambiguate duplicate names before import. For project-only exports use project as the grouping label if requested. The bar shows the five largest groups by human hours and combines the rest as Other.

Use human for ordinary work, assisted for the subset with documented AI help and agent for AI-only runs. An agent row has zero hours. Tokens and runs are integer counts. Leave missing fields blank. Omit unsupported AI claims. Read [the example](../assets/example.csv) as fictional monthly batches, not individual daily sessions. The reader ignores notes. Keep them private when selecting approved highlights.
