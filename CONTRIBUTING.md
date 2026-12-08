# Contributing to ThirdEye

Thanks for your interest! Bug reports, data fixes (a dead stream, a stale feed)
and ideas are all welcome.

## Issues

- **Bug**: something in the dashboard is broken. Use the *Bug report* template.
- **Data issue**: a feed, camera or TV channel is down, or data looks wrong. Use
  the *Data issue* template, one source per issue.
- **Idea or new data source**: use the *Feature request* template.
- **Security problem**: never in a public issue, see [SECURITY.md](SECURITY.md).

Search the existing issues before opening one.

## Pull requests

1. For anything bigger than a small fix, open an issue first so we can agree on
   the approach before you spend time on it.
2. Fork the repo and branch off `main`.
3. Keep the PR focused on one change, and describe how you tested it
   (screenshots for UI changes).
4. Run `npm run lint` before pushing.

Never commit secrets: API keys and database credentials go in a `.env` file,
which is ignored by git.

## Local setup

**Frontend** (React + Vite):

```sh
npm install
echo "VITE_API_URL=http://localhost:8000" > .env
npm run dev
```

**Backend** (FastAPI + PostgreSQL, in `backend/`):

```sh
cd backend
pip install -r requirements.txt
# .env: DB_HOST, DB_PORT, DB_USER, DB_PASSWORD, DB_NAME, AISSTREAM_API_KEY
uvicorn api:app --reload
```

The API starts the data pipelines on a schedule. The database schema is
described in the README.

## License

By contributing, you agree that your contributions are licensed under the
[GNU AGPL v3](LICENSE), like the rest of the project.
