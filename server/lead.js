import mongoose from 'mongoose';

export const Lead = mongoose.model('Lead', new mongoose.Schema({
  phone: { type: String, unique: true, required: true },
  name: String,
  stage: { type: String, enum: ['new', 'contacted', 'quoted', 'won', 'lost'], default: 'new' },
  history: [{ _id: false, role: String, content: String }],
  seen: [String],
  lastInbound: Date,
  bot: { type: Boolean, default: true },
  optOut: { type: Boolean, default: false }
}, { timestamps: true }));

export const Job = mongoose.model('Job', new mongoose.Schema({
  phone: String,
  text: String,
  auto: Boolean,
  sendAt: { type: Date, index: true },
  status: { type: String, default: 'pending' },
  error: String
}, { timestamps: true }));
