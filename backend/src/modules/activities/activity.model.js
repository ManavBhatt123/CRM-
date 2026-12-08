import mongoose from "mongoose";

const activitySchema = new mongoose.Schema(
  {
    subject: {
      type: String,
      required: [true, "Activity subject is required"],
      trim: true,
    },
    description: {
      type: String,
      trim: true,
      default: "",
    },
    type: {
      type: String,
      enum: ["call", "meeting", "email", "note"],
      required: true,
    },
    outcome: {
      type: String,
      trim: true,
      default: "",
    },
    activityDate: {
      type: Date,
      required: true,
    },
    relatedTo: {
      type: String,
      enum: ["lead", "contact", "account", "deal"],
      required: true,
    },
    relatedId: {
      type: mongoose.Schema.Types.ObjectId,
      required: true,
    },
    performedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
  },
  { timestamps: true },
);

// Database indexes
activitySchema.index({ relatedTo: 1, relatedId: 1, activityDate: -1 });
activitySchema.index({ performedBy: 1, activityDate: -1 });
activitySchema.index({ type: 1, activityDate: -1 });

const Activity = mongoose.model("Activity", activitySchema);

export default Activity;
