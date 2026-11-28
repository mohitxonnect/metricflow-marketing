# MetricFlow

A conversion-focused marketing site for a fictional developer observability platform. Built with Next.js App Router, React, TypeScript, Tailwind CSS, Lucide, and Zod.

## Screenshots

| Landing page | Integration code |
| --- | --- |
| ![MetricFlow landing page](./screenshots/01-hero.png) | ![MetricFlow code switcher](./screenshots/02-integrations.png) |

| ROI calculator | Mobile layout |
| --- | --- |
| ![MetricFlow ROI calculator](./screenshots/03-roi-calculator.png) | ![MetricFlow responsive mobile page](./screenshots/04-mobile.png) |

## Run locally

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

## Checks

```bash
npm run lint
npm run build
```

The marketing page is statically generated. The interactive latency preview and savings estimator run client-side. The demo/sandbox endpoint validates requests with Zod and returns a demo confirmation; it does not store submissions or send email.
