import mongoose from 'mongoose';

const text = (max, required = true) => ({ type: String, trim: true, maxlength: max, required });

export default mongoose.model('Request', new mongoose.Schema({
  reference: { type: String, unique: true, required: true },
  name: text(80),
  email: { ...text(120), lowercase: true, match: /^[^\s@]+@[^\s@]+\.[^\s@]+$/ },
  phone: text(30, false),
  type: { type: String, required: true, enum: ['Business website', 'Online store', 'Web application', 'Portfolio', 'Redesign', 'Something else'] },
  budget: text(60, false),
  timeline: text(60, false),
  details: { ...text(3000), minlength: 20 },
  status: { type: String, enum: ['new', 'contacted', 'quoted', 'closed'], default: 'new' }
}, { timestamps: true }));
