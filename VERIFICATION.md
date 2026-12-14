# Independent verification

1. Run `npm ci && npm test` using Node.js 20 or newer.
2. Build with `docker build -t habitgarden .`; the build compiles `better-sqlite3` with Python, make, and g++ and runs the functional suite.
3. Start `docker run --rm -p 3000:3000 -v habits-data:/app/data habitgarden` and check `GET /health`.
4. Create a habit, read and update it, create/read/update/delete a dated check-in, inspect its streak, and delete the habit. Confirm blank names return 422 and duplicate check-ins return 409.
5. Restart the container with the same volume and confirm the remaining habit/check-in data persists.
