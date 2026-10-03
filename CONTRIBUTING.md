# Contributing to Hirame

## Local setup

Use Node.js 24 or later, npm and a local MySQL 8.4 server. Use a separate database and upload folder for development. The first person to register takes ownership of any workspaces that have no owner.

Connect to MySQL as a local administrator. Replace `YOUR_PASSWORD` with a new password made of letters and numbers, then run these statements once.

```sql
CREATE DATABASE hirame_test CHARACTER SET utf8mb4;
CREATE USER 'hirame_dev'@'127.0.0.1' IDENTIFIED BY 'YOUR_PASSWORD';
GRANT ALL PRIVILEGES ON hirame_test.* TO 'hirame_dev'@'127.0.0.1';
```

In the project root, copy [.env.example](.env.example) to `.env`. Set these two values, using the same password you chose in MySQL.

```env
DATABASE_URL=mysql://hirame_dev:YOUR_PASSWORD@127.0.0.1:3306/hirame_test
UPLOAD_DIR=./uploads/dev
```

From the project root, install the three sets of dependencies, create the tables and start the API.

```sh
npm ci
npm ci --prefix backend
npm ci --prefix frontend
npm run migrate
npm run dev:api
```

In another terminal at the project root, run

```sh
npm run dev
```

Open [Hirame](http://localhost:5173) and create a test account. Use a small sample image and a made-up note. Keep private boards, passwords and session cookies out of reports and screenshots.

## Where things live

| Path | What you'll find |
| --- | --- |
| `frontend/src/account/` | Registration, login and account settings |
| `frontend/src/workspaces/` | Sidebar, workspace dialogs and API requests |
| `frontend/src/canvas/` | Drawing, selection, history and autosave |
| `packages/shared/` | Validation rules shared by the browser and API |
| `backend/src/` | Express routes, sessions, workspace queries and image uploads |
| `backend/src/db/migrations/` | Numbered migrations. Add a new file for a schema change so existing databases can upgrade. |

## Checks

Run these from the project root. The database tests require a migrated database whose name ends in `_test`. They create temporary accounts and images and remove them after the checks.

```sh
npm run lint
npm run typecheck
npm test
npm run test:db
npm run build
```

For a change to undo or redo, run just the history tests with `node --test tests/unit/history.test.ts`. The build writes the server to `backend/dist/` and the client to `frontend/dist/`.

## Before opening a pull request

- Add a note, draw over it and try **Undo** and **Redo**. Crop a sample image, change the zoom and wait for **All changes saved**. Refresh and check the crop, text and view.
- Create another workspace, switch between the two and rename one. Try the sidebar on a narrow screen. Press **?** to open the shortcuts and **Esc** to close them.
- Sign in with a second test account in a private window. Check that the first account's workspaces and images stay private.
- If you changed autosave, disconnect briefly while editing, reconnect and retry the save. Reload to check the last edit.

## Bug reports and pull requests

For a bug report, include your browser, operating system, Node.js and MySQL versions, the steps to reproduce the problem and the result you expected. A small sample file helps with image or layout issues.

Keep each pull request focused on one change. Explain how to try it, list the checks you ran and include before and after screenshots for visible changes. Mention any new settings or database migrations.
