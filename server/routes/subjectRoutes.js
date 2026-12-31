const router = require("express").Router();
const supabase = require("../config/supabase");
const requireAuth = require("../middleware/auth");

router.use(requireAuth);

// ADD SUBJECT
router.post("/add", async (req, res) => {
    const subject_name = typeof req.body.subject_name === "string" ? req.body.subject_name.trim() : "";
    if (!subject_name) {
        return res.status(400).json({ error: "subject_name is required" });
    }

    const { data, error } = await supabase
        .from("subjects")
        .insert([{ subject_name, user_id: req.user.id }])
        .select();

    if (error) return res.status(500).json(error);
    res.json(data);
});

// GET SUBJECTS
async function handleGetSubjects(req, res) {
    const { data, error } = await supabase
        .from("subjects")
        .select("*")
        .eq("user_id", req.user.id)
        .order("created_at", { ascending: true });

    if (error) return res.status(500).json(error);
    res.json(data);
}

router.get("/", handleGetSubjects);
router.get("/:user_id", handleGetSubjects);

// DELETE SUBJECT
router.delete("/:id", async (req, res) => {
    const { id } = req.params;

    const { error } = await supabase
        .from("subjects")
        .delete()
        .eq("id", id)
        .eq("user_id", req.user.id);

    if (error) return res.status(500).json(error);
    res.json({ success: true });
});

module.exports = router;