import mongoose from "mongoose";

const NodeSchema = new mongoose.Schema(
  {
    id: { type: String, required: true },
    typeId: { type: String, required: true },
    label: { type: String, required: true },
    x: { type: Number, required: true },
    y: { type: Number, required: true },
    priority: { type: Number, default: 1 },
    value: { type: String, default: "" },
    fileName: { type: String, default: "" },
  },
  { _id: false }
);

const EdgeSchema = new mongoose.Schema(
  {
    id: { type: String, required: true },
    source: { type: String, required: true },
    target: { type: String, required: true },
  },
  { _id: false }
);

const WorkflowSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    name: { type: String, required: true, trim: true, default: "Untitled Workflow" },
    description: { type: String, default: "" },
    nodes: [NodeSchema],
    edges: [EdgeSchema],
    lastOutput: {
      finalPrompt: { type: String, default: "" },
      enhancedPrompt: { type: String, default: "" },
      generatedImageUrl: { type: String, default: "" },
    },
  },
  {
    timestamps: true,
  }
);

// Virtual property to return string _id as id for frontend friendliness
WorkflowSchema.set("toJSON", {
  virtuals: true,
  transform: (doc, ret) => {
    ret.id = ret._id.toString();
    delete ret.__v;
    return ret;
  },
});

export const Workflow = mongoose.model("Workflow", WorkflowSchema);
