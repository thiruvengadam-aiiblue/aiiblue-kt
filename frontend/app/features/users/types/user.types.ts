import { z } from 'zod';

import { USER_ROLES, USER_VALIDATION_MESSAGES } from '../constants/users.constants';

export const userRoleSchema = z.enum([USER_ROLES.ADMIN, USER_ROLES.EMPLOYEE]);

export const userSortFieldSchema = z.enum([
  'created_at',
  'email',
  'full_name',
  'role',
  'is_active',
]);

export const userSortOrderSchema = z.enum(['asc', 'desc']);

export type UserRole = z.infer<typeof userRoleSchema>;
export type UserSortField = z.infer<typeof userSortFieldSchema>;
export type UserSortOrder = z.infer<typeof userSortOrderSchema>;

const apiUserSchema = z.object({
  id: z.string().uuid(),
  email: z.email(),
  full_name: z.string().min(1),
  role: userRoleSchema,
  is_active: z.boolean(),
  created_at: z.string(),
});

export const userSchema = apiUserSchema.transform((user) => ({
  id: user.id,
  email: user.email,
  fullName: user.full_name,
  role: user.role,
  isActive: user.is_active,
  createdAt: user.created_at,
}));

export type User = z.infer<typeof userSchema>;

export const userListResponseSchema = z
  .object({
    items: z.array(apiUserSchema),
    total: z.number().int().nonnegative(),
    page: z.number().int().positive(),
    page_size: z.number().int().positive(),
  })
  .transform(({ items, page_size, ...pagination }) => ({
    items: items.map((item) => userSchema.parse(item)),
    ...pagination,
    pageSize: page_size,
  }));

export type UserListResponse = z.infer<typeof userListResponseSchema>;

export type UserListFilters = {
  search: string;
  role: UserRole | null;
  isActive: boolean | null;
  page: number;
  pageSize: number;
  sortBy: UserSortField;
  sortOrder: UserSortOrder;
};

export const createUserFormSchema = z.object({
  email: z
    .string()
    .min(1, USER_VALIDATION_MESSAGES.EMAIL_REQUIRED)
    .email(USER_VALIDATION_MESSAGES.EMAIL_INVALID),
  fullName: z
    .string()
    .trim()
    .min(1, USER_VALIDATION_MESSAGES.FULL_NAME_REQUIRED)
    .max(120, USER_VALIDATION_MESSAGES.FULL_NAME_TOO_LONG),
  password: z
    .string()
    .min(1, USER_VALIDATION_MESSAGES.PASSWORD_REQUIRED)
    .min(12, USER_VALIDATION_MESSAGES.PASSWORD_TOO_SHORT)
    .max(72, USER_VALIDATION_MESSAGES.PASSWORD_TOO_LONG)
    .regex(/[A-Za-z]/, USER_VALIDATION_MESSAGES.PASSWORD_NEEDS_LETTER)
    .regex(/\d/, USER_VALIDATION_MESSAGES.PASSWORD_NEEDS_NUMBER),
  role: userRoleSchema,
});

export type CreateUserFormValues = z.infer<typeof createUserFormSchema>;

export const updateUserFormSchema = z.object({
  email: z
    .string()
    .min(1, USER_VALIDATION_MESSAGES.EMAIL_REQUIRED)
    .email(USER_VALIDATION_MESSAGES.EMAIL_INVALID),
  fullName: z
    .string()
    .trim()
    .min(1, USER_VALIDATION_MESSAGES.FULL_NAME_REQUIRED)
    .max(120, USER_VALIDATION_MESSAGES.FULL_NAME_TOO_LONG),
});

export type UpdateUserFormValues = z.infer<typeof updateUserFormSchema>;
