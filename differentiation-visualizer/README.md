# Differentiation Visualizer — Understanding Derivatives Visually

An interactive calculus learning tool for undergraduate engineering students. Explore how the derivative describes instantaneous rate of change and the slope of a tangent to a curve.

## Learning objectives

- Interpret differentiation geometrically as a tangent slope.
- Distinguish average rate of change from instantaneous rate of change.
- Relate the graph of a function to the graph of its derivative.
- Recognize increasing, decreasing, and stationary behavior from the derivative's sign.
- Understand why a derivative may fail to exist at a sharp corner or cusp.

## Features

- Explore `x²`, `x³`, `sin(x)`, `cos(x)`, `eˣ`, and `2x + 3`.
- Move point P along the curve and see its coordinates, derivative, tangent, and behavior update.
- Adjust `h` to compare a secant's average slope with the tangent's instantaneous slope.
- Animate `h → 0` and follow the corresponding value on the derivative graph.
- Show or hide tangent, secant, and derivative graphs.
- Check understanding with three interactive questions and immediate feedback.
- Responsive layout for desktop, tablet, and mobile.

## Technologies

- HTML5, CSS3, and vanilla JavaScript
- [Plotly.js](https://plotly.com/javascript/) for interactive graphs (loaded from its CDN)
- Google Fonts for typography (loaded from Google Fonts)

No build step, framework, or backend is needed. An internet connection is required to load Plotly.js and the optional web fonts.

## Run locally with VS Code Live Server

1. Download or clone this repository.
2. Open the `differentiation-visualizer` folder in Visual Studio Code.
3. If needed, install the **Live Server** extension.
4. Right-click `index.html` and choose **Open with Live Server**.

You can also open `index.html` directly in a modern browser. The graphs need an internet connection for the Plotly.js CDN.

## Upload to GitHub

1. Create a new GitHub repository.
2. Upload the four project files (`index.html`, `style.css`, `script.js`, and `README.md`) in the repository root, or upload the whole `differentiation-visualizer` folder.
3. Commit the files to the repository's default branch.

## Enable GitHub Pages

1. Open the repository on GitHub and select **Settings**.
2. Select **Pages** in the **Code and automation** section.
3. Under **Build and deployment**, choose **Deploy from a branch**.
4. Select the branch containing the files and choose `/ (root)` as the folder. If the project is in a subfolder, either move the four files to the repository root or publish the folder from a branch that has `index.html` at its root.
5. Select **Save**. After GitHub finishes deployment, follow the Pages URL shown on that settings page.

## Project files

```text
differentiation-visualizer/
├── index.html
├── style.css
├── script.js
└── README.md
```
