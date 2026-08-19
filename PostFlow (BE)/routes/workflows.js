import express from "express";
import { Workflow } from "../models/Workflow.js";
import { protect } from "../middleware/auth.js";

const router = express.Router();

// Apply auth protection to all workflow routes
router.use(protect);

// GET all workflows for logged in user
router.get("/", async (req, res) => {
  try {
    const workflows = await Workflow.find({ userId: req.user._id }).sort({ updatedAt: -1 });
    res.json(workflows);
  } catch (err) {
    res.status(500).json({ error: "Failed to fetch user workflows", details: err.message });
  }
});

// GET workflow by ID (only if owned by logged in user)
router.get("/:id", async (req, res) => {
  try {
    const workflow = await Workflow.findOne({ _id: req.params.id, userId: req.user._id });
    if (!workflow) {
      return res.status(404).json({ error: "Workflow not found" });
    }
    res.json(workflow);
  } catch (err) {
    res.status(500).json({ error: "Failed to fetch workflow", details: err.message });
  }
});

// POST create new workflow for logged in user
router.post("/", async (req, res) => {
  try {
    const { name, description, nodes, edges, lastOutput } = req.body;
    const newWorkflow = new Workflow({
      userId: req.user._id,
      name: name || "Untitled Workflow",
      description: description || "",
      nodes: nodes || [],
      edges: edges || [],
      ...(lastOutput && { lastOutput }),
    });
    const saved = await newWorkflow.save();
    res.status(201).json(saved);
  } catch (err) {
    res.status(500).json({ error: "Failed to create workflow", details: err.message });
  }
});

// PUT update workflow (only if owned by logged in user)
router.put("/:id", async (req, res) => {
  try {
    const { name, description, nodes, edges, lastOutput } = req.body;
    const updated = await Workflow.findOneAndUpdate(
      { _id: req.params.id, userId: req.user._id },
      {
        ...(name !== undefined && { name }),
        ...(description !== undefined && { description }),
        ...(nodes !== undefined && { nodes }),
        ...(edges !== undefined && { edges }),
        ...(lastOutput !== undefined && { lastOutput }),
      },
      { new: true, runValidators: true }
    );

    if (!updated) {
      return res.status(404).json({ error: "Workflow not found or unauthorized" });
    }
    res.json(updated);
  } catch (err) {
    res.status(500).json({ error: "Failed to update workflow", details: err.message });
  }
});

// DELETE workflow from MongoDB (only if owned by logged in user)
router.delete("/:id", async (req, res) => {
  try {
    const deleted = await Workflow.findOneAndDelete({ _id: req.params.id, userId: req.user._id });
    if (!deleted) {
      return res.status(404).json({ error: "Workflow not found or unauthorized" });
    }
    res.json({ message: "Workflow deleted successfully from MongoDB", id: req.params.id });
  } catch (err) {
    res.status(500).json({ error: "Failed to delete workflow", details: err.message });
  }
});

export default router;
