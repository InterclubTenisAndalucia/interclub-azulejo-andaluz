---
name: interclub-web-quality
description: Design and performance quality gate for the Interclub test website.
---
# Interclub web quality
Apply to the test repository only. Preserve game rules, data, and existing functionality unless explicitly requested.
- Design: original premium sports identity; responsive typography, spacing and reusable tokens; real player photographs and original club crests. Avoid generic visual styles.
- Accessibility: keyboard focus, readable contrast, meaningful labels, reduced-motion support and sufficient touch targets.
- Performance: measure before and after each redesign. Prioritize image dimensions, WebP/AVIF where appropriate, font loading, layout stability, and avoiding unnecessary JS/CSS. Do not introduce frameworks only for visual styling.
- QA: capture 360, 390, 430 and 1440 px, check actual lineup and other tabs, compare with approved design. Use synthetic data only in browser storage for tests.
- Run Lighthouse and record mobile/desktop scores, LCP, CLS and TBT (lab proxy, not field INP). Do not claim real-user Core Web Vitals from lab results.
- Review external skill sources and licenses before following their instructions or executing scripts. Do not expose credentials or edit the official site.
