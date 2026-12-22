import mongoose from "mongoose";

const locationAlertSchema = new mongoose.Schema(
  {
    recipient: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    location: { type: String, trim: true, default: "" },
    city: { type: String, trim: true, default: "" },
    area: { type: String, trim: true, default: "" },
    pincode: { type: String, trim: true, default: "" },
    isActive: { type: Boolean, default: true },
  },
  { timestamps: true }
);

locationAlertSchema.index({ recipient: 1, pincode: 1, location: 1, isActive: 1 });

const LocationAlert = mongoose.model("LocationAlert", locationAlertSchema);
export default LocationAlert;
