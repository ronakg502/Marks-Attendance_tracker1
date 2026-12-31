const router = require("express").Router();
const supabase = require("../config/supabase");
const requireAuth = require("../middleware/auth");

router.use(requireAuth);

// ADD A MARK COMPONENT (e.g. "Test 1", max_marks: 30)
router.post("/add", async (req, res) => {
    const { subject_id, name, max_marks } = req.body;

    if (!subject_id || !name || !max_marks) {
        return res.status(400).json({ error: "Missing required fields" });
    }

    const { data, error } = await supabase
        .from("mark_components")
        .insert([{ subject_id, user_id: req.user.id, name, max_marks: Number(max_marks) }])
        .select();

    if (error) return res.status(500).json(error);
    res.json(data);
});

// GET ALL COMPONENTS FOR ALL SUBJECTS OF AUTHENTICATED USER
async function handleGetAllComponents(req, res) {
    const { data, error } = await supabase
        .from("mark_components")
        .select("*")
        .eq("user_id", req.user.id)
        .order("created_at", { ascending: true });

    if (error) return res.status(500).json(error);
    res.json(data || []);
}

router.get("/all", handleGetAllComponents);
router.get("/all/:user_id", handleGetAllComponents);

// GET ALL COMPONENTS FOR A SUBJECT
router.get("/:subject_id", async (req, res) => {
    const { subject_id } = req.params;

    const { data, error } = await supabase
        .from("mark_components")
        .select("*")
        .eq("subject_id", subject_id)
        .eq("user_id", req.user.id)
        .order("created_at", { ascending: true });

    if (error) return res.status(500).json(error);
    res.json(data || []);
});

// DELETE A MARK COMPONENT (cascades to mark_entries)
router.delete("/:id", async (req, res) => {
    const { id } = req.params;

    const { error } = await supabase
        .from("mark_components")
        .delete()
        .eq("id", id)
        .eq("user_id", req.user.id);

    if (error) return res.status(500).json(error);
    res.json({ success: true });
});

module.exports = router;
