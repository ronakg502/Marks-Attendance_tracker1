const router = require("express").Router();
const supabase = require("../config/supabase");
const requireAuth = require("../middleware/auth");

router.use(requireAuth);

// GET all todos for authenticated user
async function handleGetTodos(req, res) {
    const { data, error } = await supabase
        .from("todos")
        .select("*")
        .eq("user_id", req.user.id)
        .order("created_at", { ascending: false });

    if (error) return res.status(500).json(error);
    res.json(data);
}

router.get("/", handleGetTodos);
router.get("/:user_id", handleGetTodos);

// ADD a todo
router.post("/add", async (req, res) => {
    const { text } = req.body;

    const { data, error } = await supabase
        .from("todos")
        .insert([{ user_id: req.user.id, text, done: false }])
        .select();

    if (error) return res.status(500).json(error);
    res.json(data[0]);
});

// TOGGLE done status
router.patch("/:id", async (req, res) => {
    const { id } = req.params;
    const { done } = req.body;

    const { data, error } = await supabase
        .from("todos")
        .update({ done })
        .eq("id", id)
        .eq("user_id", req.user.id)
        .select();

    if (error) return res.status(500).json(error);
    res.json(data[0]);
});

// DELETE all completed todos for authenticated user
async function handleClearDone(req, res) {
    const { error } = await supabase
        .from("todos")
        .delete()
        .eq("user_id", req.user.id)
        .eq("done", true);

    if (error) return res.status(500).json(error);
    res.json({ success: true });
}

router.delete("/clear-done", handleClearDone);
router.delete("/clear-done/:user_id", handleClearDone);

// DELETE a todo
router.delete("/:id", async (req, res) => {
    const { id } = req.params;

    const { error } = await supabase
        .from("todos")
        .delete()
        .eq("id", id)
        .eq("user_id", req.user.id);

    if (error) return res.status(500).json(error);
    res.json({ success: true });
});

module.exports = router;
