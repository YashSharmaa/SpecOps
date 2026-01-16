import { z } from 'zod';

// Common validation schemas

export const emailSchema = z.string().email('Invalid email address');

export const uuidSchema = z.string().uuid('Invalid UUID');

export const slugSchema = z
  .string()
  .min(3, 'Slug must be at least 3 characters')
  .max(50, 'Slug must be at most 50 characters')
  .regex(/^[a-z0-9-]+$/, 'Slug can only contain lowercase letters, numbers, and hyphens');

// Organization schemas
export const createOrganizationSchema = z.object({
  name: z.string().min(1, 'Organization name is required').max(100),
  slug: slugSchema,
});

export const updateOrganizationSchema = z.object({
  name: z.string().min(1).max(100).optional(),
  slug: slugSchema.optional(),
  subscription_tier: z.enum(['free', 'professional', 'enterprise']).optional(),
});

// Workspace schemas
export const createWorkspaceSchema = z.object({
  organizationId: uuidSchema,
  name: z.string().min(1, 'Workspace name is required').max(200),
  description: z.string().max(1000).optional(),
});

export const updateWorkspaceSchema = z.object({
  name: z.string().min(1).max(200).optional(),
  description: z.string().max(1000).optional(),
  status: z.enum(['active', 'archived', 'deleted']).optional(),
});

// Document schemas
export const documentTypeSchema = z.enum([
  'master_spec',
  'architecture',
  'engineering',
  'design',
  'qa',
  'devops',
  'data_science',
  'agents_md',
  'custom',
]);

export const createDocumentSchema = z.object({
  workspaceId: uuidSchema,
  type: documentTypeSchema,
  title: z.string().min(1, 'Document title is required').max(200),
});

export const updateDocumentSchema = z.object({
  title: z.string().min(1).max(200).optional(),
  status: z.enum(['draft', 'in_review', 'approved', 'archived']).optional(),
});

// Member schemas
export const addWorkspaceMemberSchema = z.object({
  userId: z.string().min(1),
  roleId: uuidSchema,
});

export const updateMemberRoleSchema = z.object({
  roleId: uuidSchema,
});

// Comment schemas
export const createCommentSchema = z.object({
  documentId: uuidSchema,
  content: z.string().min(1, 'Comment cannot be empty').max(5000),
  parentId: uuidSchema.optional(),
  position: z.object({
    line: z.number().optional(),
    ch: z.number().optional(),
    nodeId: z.string().optional(),
  }).optional(),
  mentions: z.array(z.string()).optional(),
});

export const updateCommentSchema = z.object({
  content: z.string().min(1).max(5000),
});

// Invitation schemas
export const createInvitationSchema = z.object({
  workspaceId: uuidSchema,
  email: emailSchema,
  roleId: uuidSchema,
});

// AI Session schemas
export const startAISessionSchema = z.object({
  workspaceId: uuidSchema,
  sessionType: z.enum(['requirements', 'refinement', 'validation', 'generation']).optional(),
  initialContext: z.record(z.unknown()).optional(),
});

export const sendAIMessageSchema = z.object({
  sessionId: uuidSchema,
  content: z.string().min(1),
});

// Helper to validate request body
export function validateSchema<T>(schema: z.ZodSchema<T>, data: unknown): T {
  return schema.parse(data);
}
