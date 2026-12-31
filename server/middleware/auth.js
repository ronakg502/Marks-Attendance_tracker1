const supabase = require("../config/supabase");

/**
 * Verifies the Supabase Bearer JWT from the Authorization header
 * and attaches the authenticated user to req.user.
 */
async function requireAuth(req, res, next) {
    const authHeader = req.headers.authorization || "";
    if (!authHeader.toLowerCase().startsWith("bearer ")) {
        return res.status(401).json({ error: "Missing or invalid authorization header" });
    }

    const token = authHeader.slice(7).trim();
    if (!token) {
        return res.status(401).json({ error: "Missing access token" });
    }

    try {
        const { data, error } = await supabase.auth.getUser(token);
        if (error || !data?.user) {
            return res.status(401).json({ error: "Invalid or expired token" });
        }

        req.user = data.user;
        req.accessToken = token;
        return next();
    } catch {
        return res.status(401).json({ error: "Authentication failed" });
    }
}

module.exports = requireAuth;
