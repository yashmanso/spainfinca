/**
 * Read-only mode (decision D014). True on Vercel, where files cannot be written.
 * The value is fixed at build time, so the browser and the server agree.
 */
export const READ_ONLY = process.env.NEXT_PUBLIC_READ_ONLY === "1";

/** Where the full app runs. The bookmarklet always sends here when built in read-only mode. */
export const LOCAL_ORIGIN = "http://localhost:9999";

export const READ_ONLY_MESSAGE =
  "This is the read-only online copy. Add and edit houses in the app on your computer (npm run serve, then http://localhost:9999), then press Save to GitHub. This copy updates after each push.";

/** Answer for write requests in read-only mode. */
export const readOnlyResponse = () => Response.json({ error: READ_ONLY_MESSAGE, readOnly: true }, { status: 403 });
