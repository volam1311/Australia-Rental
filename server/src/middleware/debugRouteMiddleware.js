// Only allow debug routes when ENABLE_DEBUG_ROUTES=true (e.g. when running rentalapi-tests).
// Otherwise respond 404 so the route looks like it does not exist.
export function requireDebugRoutes(_req, res, next) {
    if (process.env.ENABLE_DEBUG_ROUTES === "true") {
        return next();
    }
    return res.status(404).json({ error: true, message: "Not found" });
}
