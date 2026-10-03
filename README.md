<h1 align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="docs/images/wordmark-dark.svg">
    <img src="frontend/public/wordmark.svg" width="172" alt="Hirame">
  </picture>
</h1>

<p align="center"><em>Arrange images, notes, sketches and YouTube videos on a private canvas.</em></p>

<p align="center">
  <a href="#installation"><img src="https://img.shields.io/badge/Install-Docker-2496ED?style=flat-square&amp;logo=docker&amp;logoColor=white" alt="Install Hirame with Docker"></a>
  <a href="#work-on-the-canvas"><img src="https://img.shields.io/badge/Guide-Canvas-286B48?style=flat-square" alt="Canvas guide"></a>
  <a href="CONTRIBUTING.md"><img src="https://img.shields.io/badge/Contribute-Local_setup-386BED?style=flat-square" alt="Contributing to Hirame"></a>
</p>

<p align="center">
  <picture>
    <source media="(max-width: 540px)" srcset="docs/images/hirame-phone.png">
    <img src="docs/images/hirame-overview.png" width="1200" alt="Hirame workspace with canvas tools above and zoom, undo and redo controls at the lower left">
  </picture>
</p>

## About Hirame

Drop two versions of a poster onto the canvas. Draw an arrow to the detail you want to change, then add a note beside it. You can keep the rest of the project in the same workspace or start a new one from the sidebar.

Each account has its own workspaces. Hirame saves your edits as you go, including the position and zoom of the canvas. Open a workspace again and you can pick up where you left off.

<br>

## Built with

![TypeScript](https://img.shields.io/badge/TypeScript-3178C6?style=for-the-badge&logo=typescript&logoColor=white)
![Vite](https://img.shields.io/badge/Vite-646CFF?style=for-the-badge&logo=vite&logoColor=white)
![React](https://img.shields.io/badge/React-20232A?style=for-the-badge&logo=react&logoColor=61DAFB)
![Node.js](https://img.shields.io/badge/Node.js-43853D?style=for-the-badge&logo=nodedotjs&logoColor=white)
![Express](https://img.shields.io/badge/Express-20232A?style=for-the-badge&logo=express&logoColor=white)
![MySQL](https://img.shields.io/badge/MySQL-4479A1?style=for-the-badge&logo=mysql&logoColor=white)

Hirame uses Konva to draw the canvas and Sharp to prepare images. MySQL stores accounts, workspaces and the objects on each canvas. The image files live on disk.

<br>

## Installation

Docker Compose runs Hirame and MySQL together. For development, you can also run them directly on your computer.

<details>
<summary><strong>Docker Compose with the Docker Hub image</strong></summary>

Save [compose.yml](compose.yml) in a new folder. Create a file named `.env` beside it and paste in these settings.

```env
MYSQL_PASSWORD=
MYSQL_ROOT_PASSWORD=
DATABASE_URL=mysql://hirame:YOUR_PASSWORD@db:3306/hirame
```

Choose two different long passwords made of letters and numbers. Fill in the first two lines, then replace `YOUR_PASSWORD` in the last line with the value of `MYSQL_PASSWORD`. Save the file.

Open a terminal in that folder and run

```sh
docker compose -f compose.yml up -d
```

Open [Hirame](http://localhost:4000) once MySQL finishes starting. To stop both services, run `docker compose -f compose.yml down`.

</details>

<details>
<summary><strong>Docker Compose from source</strong></summary>

Download the repository and open its root folder. Copy [.env.example](.env.example) to `.env`.

Open `.env` in a text editor. Set `MYSQL_PASSWORD` and `MYSQL_ROOT_PASSWORD` to different long passwords made of letters and numbers. Replace `YOUR_PASSWORD` in `DATABASE_URL` with the value of `MYSQL_PASSWORD`. Save the file and run

```sh
docker compose -f docker-compose.yml up -d --build
```

Open [Hirame](http://localhost:4000) once MySQL finishes starting. To stop both services, run `docker compose -f docker-compose.yml down`.

</details>

<details>
<summary><strong>Run locally for development</strong></summary>

Install Node.js 24 or later, npm and MySQL 8.4. Use a separate project folder if you already run Hirame with Docker.

Start MySQL and connect as a local administrator. Choose a new password made of letters and numbers. Replace `YOUR_PASSWORD` below and run these statements once.

```sql
CREATE DATABASE hirame CHARACTER SET utf8mb4;
CREATE USER 'hirame'@'127.0.0.1' IDENTIFIED BY 'YOUR_PASSWORD';
GRANT ALL PRIVILEGES ON hirame.* TO 'hirame'@'127.0.0.1';
```

Download the project and copy [.env.example](.env.example) to `.env` in the project root. Leave `MYSQL_PASSWORD` and `MYSQL_ROOT_PASSWORD` blank. Replace the `DATABASE_URL` line with the following, using the password you chose in MySQL.

```env
DATABASE_URL=mysql://hirame:YOUR_PASSWORD@127.0.0.1:3306/hirame
```

From the project root, install the dependencies, create the tables and start the API.

```sh
npm ci
npm ci --prefix backend
npm ci --prefix frontend
npm run migrate
npm run dev:api
```

Leave the API running. Open a second terminal in the project root and run

```sh
npm run dev
```

Open [Hirame](http://localhost:5173). Vite forwards requests under `/api` to the API on port 4000. To stop Hirame, press **Ctrl + C** in both terminals.

</details>

<br>

## Your first workspace

1. Choose **Create an account**. Enter a username and a password with at least 12 characters.
2. Select **Untitled workspace** in the header to open **Workspace options**. Choose **Rename workspace** and enter **Alpine posters**. Select **Save name**.
3. Choose **Add a note**, type **Try a warmer sky** and press **Esc** or tap outside the note. Wait for the green dot beside **All changes saved**. On a phone, only the dot appears. If you see **Retry save**, check your connection and select it before you reload.

Already have an image? Drag it onto the canvas or choose **Add image**. Double-click the image, drag a corner of the selection and choose **Apply crop**. You can return to the full image with **Reset crop**.

<br>

## Work on the canvas

Choose **New workspace** above the workspace list to start another canvas. On a phone, tap **Show workspaces** at the top left. Pick a workspace or tap outside the list to close it.

Hover over a tool or focus it with **Tab** to see its name and shortcut, if it has one. Use **Paste** on a blank canvas to insert text or an image from the clipboard.

Zoom, undo and redo are at the bottom left. Choose the zoom percentage to reset the view, or **Fit entire canvas** to see the whole workspace. Hold **Space** and drag to pan. Press **?** or choose the question mark beside your account to see the shortcuts.

<details>
<summary><strong>Sketch over an image</strong></summary>

Press **B** or choose **Brush**. Pick an ink color and adjust **Thickness**. Tap the brush preview to fold the settings away while you draw. Press **V** to select objects again. Hold **Shift** and click to select several objects. Use **Bring to front** to put the selection above your sketch.

</details>

<details>
<summary><strong>Add a video reference</strong></summary>

Paste a YouTube link with **Ctrl + V** or **Cmd + V**, or choose **Add YouTube link** and enter the address. The card stays on your canvas. Previews and playback need a connection to YouTube.

</details>

<br>

## Configuration

Docker publishes Hirame only on this computer at [localhost:4000](http://localhost:4000). Keep `.env` private. Compose passes the root password only to MySQL. MySQL reads the passwords when it creates the database. To rotate a password later, change it in MySQL first, then update `.env` and recreate the services.

For local development, edit `.env` in the project root and restart both servers after changing a setting.

| Variable | Local default | Purpose |
| --- | --- | --- |
| `DATABASE_URL` | Required | MySQL connection URL for Hirame |
| `HOST` | `127.0.0.1` | Address the API listens on |
| `PORT` | `4000` | API port |
| `HIRAME_API_PROXY_TARGET` | `http://127.0.0.1:4000` | Address Vite forwards API requests to |
| `VITE_API_URL` | `/api` | API path the browser uses |
| `UPLOAD_DIR` | `./uploads` | Image folder relative to `backend/` |
| `MAX_UPLOAD_MB` | `15` | Maximum size of one upload in MB, up to 50 |
| `CLIENT_ORIGIN` | Unset | Additional browser origin allowed to call the API |
| `TRUST_PROXY` | Unset | Trusted proxy address or subnet |

If you change `PORT`, update `HIRAME_API_PROXY_TARGET` to match. Hirame needs write access to the image folder. It saves uploads as WebP files with a maximum of 4096 pixels on the longest side.

<br>

## Updates and backups

<details>
<summary><strong>Update a Docker installation</strong></summary>

Back up your data first. Keep the same folder name so Compose uses the same volumes. Keep your existing `.env`.

For the Docker Hub image, run

```sh
docker compose -f compose.yml pull hirame
docker compose -f compose.yml up -d
```

For a source build, update the project files and run

```sh
docker compose -f docker-compose.yml up -d --build
```

</details>

<details>
<summary><strong>Update a local installation</strong></summary>

Stop both development servers and back up your data. Update the project files, keeping your `.env` and upload folder. From the project root, run

```sh
npm ci
npm ci --prefix backend
npm ci --prefix frontend
npm run migrate
```

Start both servers again using the [installation instructions](#installation). When upgrading a database with unowned workspaces, register your account first. The first account claims those workspaces.

</details>

<details>
<summary><strong>What should I back up?</strong></summary>

With Docker, stop both services and back up the `database` and `uploads` volumes together. Store `.env` securely with the backup. Restore both volumes before starting the same MySQL version. Avoid `down -v`, which deletes the volumes.

For a local installation, stop Hirame while you make a copy. Export the MySQL database and copy `backend/uploads/` or the folder you chose for `UPLOAD_DIR`. Keep your `.env` file private and store it with the backup.

To restore, import the export into an empty database and put the images back in the upload folder. Check `DATABASE_URL` and `UPLOAD_DIR` before restarting Hirame. Open a familiar workspace and check that its notes and images appear together.

</details>

<br>

## Contributing

See [Contributing to Hirame](CONTRIBUTING.md) for the development setup, test commands and tips for reporting a bug.

## License

[MIT](LICENSE)
