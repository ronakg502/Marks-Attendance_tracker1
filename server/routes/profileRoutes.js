const router = require("express").Router();
const supabase = require("../config/supabase");
const requireAuth = require("../middleware/auth");

router.use(requireAuth);

// GET authenticated user's profile (auto-creates row if missing for existing users)
router.get("/", async (req, res) => {
    const userId = req.user.id;

    const { data, error } = await supabase
        .from("profiles")
        .select("*")
        .eq("id", userId)
        .single();

    if (error && error.code !== "PGRST116") {
        return res.status(500).json(error);
    }

    if (data) {
        return res.json(data);
    }

    const fallbackPhone =
        typeof req.user.user_metadata?.phone === "string" && req.user.user_metadata.phone.trim()
            ? req.user.user_metadata.phone.trim()
            : null;

    const { data: created, error: createError } = await supabase
        .from("profiles")
        .upsert(
            [{
                id: userId,
                phone: fallbackPhone,
                timezone: "Asia/Kolkata",
                notify_before_mins: 10,
                notifications_enabled: true,
            }],
            { onConflict: "id" }
        )
        .select()
        .single();

    if (createError) return res.status(500).json(createError);
    res.json(created);
});

// UPDATE (or upsert) authenticated user's profile and IST notification preferences
router.put("/", async (req, res) => {
    const userId = req.user.id;
    const { phone, timezone, notify_before_mins, notifications_enabled } = req.body;

    const payload = {
        id: userId,
        updated_at: new Date().toISOString(),
    };

    if (phone !== undefined) {
        payload.phone = typeof phone === "string" && phone.trim() ? phone.trim() : null;
    }
    if (timezone !== undefined && typeof timezone === "string" && timezone.trim()) {
        payload.timezone = timezone.trim();
    }
    if (notify_before_mins !== undefined) {
        payload.notify_before_mins = Number(notify_before_mins);
    }
    if (notifications_enabled !== undefined) {
        payload.notifications_enabled = Boolean(notifications_enabled);
    }

    const { data, error } = await supabase
        .from("profiles")
        .upsert([payload], { onConflict: "id" })
        .select()
        .single();

    if (error) return res.status(500).json(error);
    res.json(data);
});

module.exports = router;
