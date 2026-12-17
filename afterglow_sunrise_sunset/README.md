# Afterglow — Sunrise & Sunset Forecast

A responsive web app that shows local sunrise/sunset times and estimates the potential for colorful golden-hour skies using forecast cloud layers, precipitation probability, visibility, and weather codes.

## Features
- Search for a city or use browser geolocation.
- Show today's local sunrise and sunset times.
- Estimate sunrise and sunset color potential separately (0–100).
- Show total, low, mid, and high cloud cover, rain probability, and visibility.
- Explain which forecast factors influence the estimate.
- Responsive layout; no API key or backend required.

## Data sources
- [Open-Meteo Geocoding API](https://open-meteo.com/en/docs/geocoding-api)
- [Open-Meteo Forecast API](https://open-meteo.com/en/docs)

## Run locally
This is a static website. Extract the ZIP and open `index.html` in a modern browser.
For a local server, run `python -m http.server 8000` from the project folder and open `http://localhost:8000`.

## Publish with GitHub Pages
1. Create a GitHub repository, e.g. `afterglow-sky-forecast`.
2. Upload `index.html`, `README.md`, and the `static/` folder to the repository root.
3. Go to **Settings → Pages**.
4. Choose **Deploy from a branch**, select `main` and `/ (root)`, then save.
5. GitHub Pages will show your public website URL when deployment completes.

## How the score works
The score is an experimental heuristic in `static/app.js` (`scoreSky()`), not a meteorological guarantee. It adjusts a neutral baseline using:
- Moderate mid/high clouds, which can reflect warm light.
- Thick low clouds, which can obscure the horizon.
- Total cloud cover and precipitation probability.
- Forecast visibility and weather codes for fog, rain, showers, or storms.

The app checks forecast values around the nearest hourly time to sunrise and sunset. It does not analyze a live sky-camera image. Hills, buildings, pollution, dust, and rapidly changing weather can affect what you see.

## Project structure
```text
afterglow-sky-forecast/
├── index.html
├── README.md
└── static/
    ├── app.js
    └── style.css
```
