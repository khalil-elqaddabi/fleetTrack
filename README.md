# FleetTrackPRO

FleetTrackPRO is a full-stack fleet management project. The backend API and React frontend are kept together in this repository.

## Project layout

- `GFTR/` — Node.js, Express, and MongoDB backend. See [`GFTR/README.md`](GFTR/README.md) for API setup and configuration.
- `ftr_frontend/` — React and Vite frontend. See [`ftr_frontend/README.md`](ftr_frontend/README.md) for UI architecture and Sprint 3 documentation.

## Local setup

Install dependencies in each application directory. For backend configuration, copy `GFTR/.env.example` to `GFTR/.env` and replace the placeholders locally. For frontend configuration, copy `ftr_frontend/.env.example` to `ftr_frontend/.env`. Environment files are ignored by Git.

```sh
cd GFTR && npm install
cd ../ftr_frontend && npm install
```

Start the backend and frontend in separate terminals using `npm run dev` in each directory. Start MongoDB before the backend.

## Verification

```sh
cd GFTR && npm test
cd ../ftr_frontend && npm run lint && npm run build && npm run test:integration
```

The frontend project includes its Sprint 3 integration scenarios and required project briefs under `ftr_frontend/`.
