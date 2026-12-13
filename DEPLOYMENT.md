# Deploying MENTORA

MENTORA deploys as **one Node.js web service**. In production the Express server also serves the built React app, so there is a single URL, no cross-origin settings and one place to put the Gemini key.

> I have not deployed MENTORA anywhere, and no deployment URL or credentials exist in this project. These are the steps for you to follow. Where I could not verify a hosting detail myself, I say so.

## 1. What the server needs

| Need | Why |
| --- | --- |
| Node.js 22 or newer | The server uses a Node 22 feature to read `.env` files and runs TypeScript through `tsx`. |
| `npm ci --include=dev && npm run build` at build time | Builds the frontend into `dist/` (needs the dev dependencies: Vite, TypeScript). |
| `npm start` at run time | Starts the server with `NODE_ENV=production`. |
| `GEMINI_API_KEY` as a secret environment variable | The tutor calls Gemini from the server only. |
| A **persistent disk** and `MENTORA_STORAGE_DIR` | Keeps materials, extracted text, original PDFs, generated questions and learning attempts. |
| Health check path `/api/health` | Returns `{"data":{"status":"ok",...}}` once the server is up. |

At startup in production the server checks its configuration and refuses to start, with a plain message, if: the Gemini key is missing (unless `MENTORA_ALLOW_NO_AI=1`), `PORT` or `RATE_LIMIT_PER_MINUTE` is invalid, the built frontend (`dist/index.html`) is missing, or the storage folder is not writable. It never prints the key.

## 2. Persistent storage (important)

Everything MENTORA remembers is plain files:

| Data | Location under the storage folder |
| --- | --- |
| Material list | `data/materials.json` |
| Extracted text (per page) | `data/texts/<id>.json` |
| Generated questions (with expected concepts and evidence) | `data/questions.json` |
| Learning attempts (scores, topics) | `data/attempts.json` |
| Original uploaded PDFs | `uploads/<id>.pdf` |

Set **`MENTORA_STORAGE_DIR`** to a folder on a persistent disk and all of the above is kept there. If you do not, the data lives inside the application folder and, on most hosts, **is erased on every deploy and restart**. In production the server prints a warning when this variable is not set.

**Render specifics** (from Render's documentation, checked while preparing this guide):

- A persistent disk can only be attached to a **paid** web service. By default Render services have an ephemeral filesystem, and only files under the disk's mount path survive deploys and restarts.
- A service with a disk runs as a **single instance** (no scaling out) and has a few seconds of downtime on each deploy.
- Free web services have no disk. Sources I checked also say free services sleep after roughly 15 minutes without traffic, so the first request afterwards is slow. Confirm current plan limits and prices on Render's pricing page; I have not quoted prices because they change.

Back up important demo data separately if you can. Render offers disk snapshots from the service's Disk page.

## 3. Deploy on Render (with a persistent disk)

1. Push the project to a GitHub repository. Do **not** commit `server/.env` (it is already in `.gitignore`).
2. In Render choose **New → Blueprint** and select the repository. Render reads `render.yaml` (service `mentora`, build/start commands, health check, a 1 GB disk mounted at `/var/data`, and `MENTORA_STORAGE_DIR=/var/data/mentora`).
3. When Render asks for `GEMINI_API_KEY`, paste your key into that field. It is stored as a secret in Render, not in the repository. (You can change it later under **Environment**.)
4. Wait for the build and deploy to finish. The logs should show `Production server listening on port ...` and `Gemini: API key detected`.
5. Open `https://<your-service>.onrender.com/api/health`. You should see `"status":"ok"`.
6. Open the site root, upload a PDF in **My Library**, and run one question in **Learning Session**.
7. **Persistence check:** note your material, then use **Manual Deploy → Restart** (or redeploy). After it comes back, the material and your progress should still be there. If they are gone, the disk is not mounted where `MENTORA_STORAGE_DIR` points.

If you prefer the dashboard to a Blueprint: **New → Web Service**, runtime Node, build command `npm ci --include=dev && npm run build`, start command `npm start`, health check path `/api/health`, add the disk (mount path `/var/data`), and set the environment variables in the table below.

## 4. Free-tier demo (no persistence)

You can remove the `disk` block, set `plan: free` (or choose the free instance type) and skip `MENTORA_STORAGE_DIR`. It works, but:

- uploaded materials, questions and progress are **lost on every deploy and restart**;
- the service sleeps when idle, so the first request can be slow (the app shows "may still be starting up");
- the server prints a startup warning about unpersisted data.

Upload your demo material shortly before presenting, and do not redeploy afterwards. For a judged demo a paid instance with a disk, or running locally, is safer.

## 5. Environment variables

Set these in the hosting dashboard. Never put them in frontend code or commit them.

| Variable | Required | Purpose |
| --- | --- | --- |
| `GEMINI_API_KEY` | Yes (production) | Your Gemini API key. **Secret.** Used only by the server. |
| `GEMINI_MODEL` | No | Model id. Default `gemini-3.8-flash`. Change it (for example to `gemini-3.5-flash-lite`) and restart to switch. |
| `NODE_ENV` | Yes (`production`) | Makes the server serve the built frontend and validate its configuration. `npm start` sets it for you. |
| `MENTORA_STORAGE_DIR` | Strongly recommended | Folder on a persistent disk for all data (see section 2). |
| `PORT` | No | Provided by the host. Default 8787 locally. |
| `MENTORA_ALLOW_NO_AI` | No | `1` lets production start without a Gemini key (tutor disabled). |
| `RATE_LIMIT_PER_MINUTE` | No | Uploads and AI calls per IP per minute. Default 60 in production, `0` turns it off. |
| `TRUST_PROXY` | No | Reverse proxies in front of the server. Default 1 in production. |
| `GEMINI_TIMEOUT_MS` | No | Gemini request timeout (default 45000). |
| `MENTORA_DATA_DIR`, `MENTORA_UPLOADS_DIR` | No | Override the two storage folders individually. |
| `SERVE_FRONTEND`, `MENTORA_STATIC_DIR` | No | Advanced: control serving of the built frontend. |
| `CORS_ORIGIN` | No | Only for running the frontend on a different origin (not needed in production). |
| `NODE_VERSION` | Render only | `22`, so Render uses a supported Node version. If the build fails on Node version, also confirm it under Environment. |

## 6. Things to know before sharing the URL

- **There is no login.** Anyone with the URL can upload files and use the AI, which spends your Gemini quota. The built-in limiter (60 uploads/AI calls per minute per IP by default) reduces abuse but is not authentication. Share the link only as widely as needed, set a quota or budget alert for your key in Google AI Studio, and consider rotating the key after the hackathon.
- Materials are visible to everyone who uses the site (single shared library). Do not upload private documents to a public demo.
- The site loads fonts from Google Fonts. If that is blocked it falls back to system fonts.
- Check that no secret reached Git: `git log --all --full-history -- server/.env` should print nothing, and `git grep -nE "AIza[0-9A-Za-z_-]{30,}" $(git rev-list --all)` should find nothing. (I could not check your real repository's history; run these yourself.)

## 7. Troubleshooting

| Startup message | Meaning |
| --- | --- |
| `GEMINI_API_KEY is not set` | Add the secret in the dashboard, or set `MENTORA_ALLOW_NO_AI=1`. |
| `The built frontend was not found (dist/index.html)` | The build step did not run. Use `npm ci --include=dev && npm run build` as the build command. |
| `The storage folder ... is not writable` | The disk is not mounted at the path you set, or has the wrong permissions. |
| `Data is stored inside the application folder` (warning) | `MENTORA_STORAGE_DIR` is not set, so data will not persist. |
| Tutor says the AI service rejected the key / model unavailable | Check the key, or set `GEMINI_MODEL` to a supported model. |
| `429 Too many requests` in the app | The per-IP limiter tripped; wait a minute, or raise `RATE_LIMIT_PER_MINUTE`. |

## 8. Other hosts

Any host that runs Node 22 and offers a persistent volume works the same way: build with `npm ci --include=dev && npm run build`, start with `npm start`, mount a volume, set `MENTORA_STORAGE_DIR` to it and set `GEMINI_API_KEY` as a secret. I have not tested other providers.

## 9. Running the production build locally

```bash
npm run build
GEMINI_API_KEY=<your key> MENTORA_STORAGE_DIR=./local-data npm start   # http://localhost:8787
```

(Or keep the key in `server/.env`.) Without a key add `MENTORA_ALLOW_NO_AI=1`.
