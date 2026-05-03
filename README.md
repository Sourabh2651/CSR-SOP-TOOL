# SOP Decision Support

SOP Decision Support is a browser-based tool for FTC and NFTC decision handling. It helps agents enter case inputs, calculate the correct rule path, and review workbook-backed outputs in a simple interface.

## Files

- `index.html`: main page structure
- `styles.css`: interface styling
- `app.js`: page bootstrapping
- `app-logic.js`: decision logic and interactions
- `sop-data.js`: embedded data loader
- `sop-data.json`: SOP decision data

## How to run

Because this is a static HTML/CSS/JavaScript project, you can open `index.html` directly in a browser.

For a better local development experience, you can also serve the folder with a simple local server, for example:

```bash
python3 -m http.server 8000
```

Then open `http://localhost:8000`.
