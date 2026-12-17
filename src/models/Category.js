import mongoose from 'mongoose';

const categorySchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    name: { type: String, required: true, trim: true, maxlength: 50 },
    normalizedName: { type: String, required: true, lowercase: true, trim: true },
    icon: { type: String, required: true, default: 'tag', maxlength: 40 },
    color: { type: String, required: true, default: '#0F172A', match: /^#[0-9A-Fa-f]{6}$/ },
    isArchived: { type: Boolean, default: false },
  },
  { timestamps: true }
);

categorySchema.index({ userId: 1, normalizedName: 1 }, { unique: true });

export default mongoose.models.Category || mongoose.model('Category', categorySchema);
