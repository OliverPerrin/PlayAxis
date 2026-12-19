# PlayAxis frontend

React 18 with React Router and Leaflet, built with Create React App.

```sh
npm ci
npm start        # http://localhost:3000, proxying /api to localhost:8000
npm run lint
CI=true npm test
npm run build
```

Start the backend first with `python dev.py` from `backend/`.

[Architecture](../docs/architecture.md#frontend) explains the folders and [design](../docs/design.md) covers the visual system. `.env.example` lists the optional settings. Anything named `REACT_APP_*` ends up in the public bundle, so provider keys belong on the backend.
