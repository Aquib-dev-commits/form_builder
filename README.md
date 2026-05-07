# Infollion Nested Form Builder

React + Vite + TypeScript implementation of the nested form assignment.

## Features

- Add, edit, and delete parent questions.
- Add recursive child questions only when a True/False question is answered `True`.
- Delete any question with all of its descendants.
- Auto-number questions from their current position, such as `Q1`, `Q1.1`, and `Q1.1.1`.
- Submit the form to render a hierarchical read-only preview.
- Persist the draft in localStorage under `infollion:nested-form:v1`.
- Drag-and-drop reorder top-level parent questions with dnd-kit.

## Setup

```bash
npm install
npm run dev
```

The app will run on the local Vite URL printed by the terminal.

## Deployment

The app is configured for GitHub Pages at:

```text
https://aquib-dev-commits.github.io/form_builder/
```

The published build is served from the `gh-pages` branch.

## Scripts

```bash
npm run dev       # start the development server
npm run test      # run unit tests
npm run build     # type-check and create a production build
npm run preview   # preview the production build locally
```

## Notes

The assignment PDF mentions a backend deliverable, but the feature list explicitly says no backend or API integration is required. This project implements the requested frontend-only behavior.
