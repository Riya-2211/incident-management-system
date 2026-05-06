import mongoose from 'mongoose';

const rawSignalSchema = new mongoose.Schema(
  {
    workItemId: { type: String, required: false, index: true },
    componentId: { type: String, required: true, index: true },
    severity: { type: String, required: true },
    message: { type: String, required: true },
    timestamp: { type: Date, required: true },
    payload: { type: Object, default: {} }
  },
  { timestamps: true }
);

export const RawSignal = mongoose.model('RawSignal', rawSignalSchema);
