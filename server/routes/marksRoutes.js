const router = require("express").Router();
const supabase = require("../config/supabase");
const requireAuth = require("../middleware/auth");

router.use(requireAuth);

// ADD / UPDATE MARKS FOR A SUBJECT
router.post("/add", async (req, res) => {
    const { subject_id, test1, test2, final } = req.body;
    const user_id = req.user.id;

    // Check if marks already exist for this subject
    const { data: existing } = await supabase
        .from("marks")
        .select("id")
        .eq("subject_id", subject_id)
        .eq("user_id", user_id)
        .single();

    let result;
    if (existing) {
        result = await supabase
            .from("marks")
            .update({ test1, test2, final })
            .eq("id", existing.id)
            .eq("user_id", user_id);
    } else {
        result = await supabase
            .from("marks")
            .insert([{ subject_id, user_id, test1, test2, final }]);
    }

    if (result.error) return res.status(500).json(result.error);
    res.json(result.data);
});

// GET ALL MARKS FOR AUTHENTICATED USER
async function handleGetAllMarks(req, res) {
    const { data, error } = await supabase
        .from("marks")
        .select("*")
        .eq("user_id", req.user.id);

    if (error) return res.status(500).json(error);
    res.json(data);
}

router.get("/all", handleGetAllMarks);
router.get("/all/:user_id", handleGetAllMarks);

// GET MARKS FOR A SUBJECT
router.get("/:subject_id", async (req, res) => {
    const { subject_id } = req.params;

    const { data, error } = await supabase
        .from("marks")
        .select("*")
        .eq("subject_id", subject_id)
        .eq("user_id", req.user.id)
        .single();

    if (error && error.code !== "PGRST116") return res.status(500).json(error);
    res.json(data || null);
});

module.exports = router;