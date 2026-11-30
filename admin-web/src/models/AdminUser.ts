import mongoose, { Schema, type Model } from 'mongoose';
import type { AdminModuleKey, AdminRole } from '@/lib/rbac';

export interface AdminUserDoc {
  username: string;
  name: string;
  email?: string;
  passwordHash: string;
  role: AdminRole;
  permissions: AdminModuleKey[];
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const AdminUserSchema = new Schema<AdminUserDoc>(
  {
    username: { type: String, required: true, unique: true, lowercase: true, trim: true },
    name: { type: String, required: true, trim: true },
    email: { type: String, default: '', lowercase: true, trim: true },
    passwordHash: { type: String, required: true },
    role: {
      type: String,
      required: true,
      enum: ['SUPER_ADMIN', 'CONTENT_ADMIN', 'EDITOR', 'VIEWER'],
      default: 'EDITOR',
    },
    permissions: {
      type: [String],
      default: ['overview'],
    },
    isActive: { type: Boolean, default: true },
  },
  { timestamps: true, collection: 'admin_users' }
);

export const AdminUser: Model<AdminUserDoc> =
  mongoose.models.AdminUser ||
  mongoose.model<AdminUserDoc>('AdminUser', AdminUserSchema, 'admin_users');
