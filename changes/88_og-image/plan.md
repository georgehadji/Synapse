---
status: done   # planned | approved | done
commits: [844625b]
---

# New link-card image

## Why
`og-image.png` still said "choose a council of historical thinkers", which is no longer what the app does (change 84).

## What
`og-image.png` redrawn at 1200x630 in the same look (stone ground, white sheet, logo, "Synapse" and one blue rule, Commissioner), with the line "Describe a dilemma and a council of AI models weighs it to a verdict." `og:image:alt` in `index.html` says the same.

## Check results
Tests all passed (the test reads the PNG's 1200x630 header). Looked at the rendered image.
