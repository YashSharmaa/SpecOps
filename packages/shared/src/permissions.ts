// Permission checking utilities

export type Permission =
  | '*' // All permissions
  | 'view_all'
  | 'view_assigned'
  | 'edit_architecture'
  | 'edit_engineering'
  | 'edit_design'
  | 'edit_qa'
  | 'edit_devops'
  | 'edit_data_science'
  | 'edit_tasks'
  | 'comment'
  | 'create_links'
  | 'manage_members'
  | 'manage_workspace';

export function hasPermission(
  userPermissions: Permission[],
  requiredPermission: Permission
): boolean {
  // Wildcard permission grants everything
  if (userPermissions.includes('*')) {
    return true;
  }

  return userPermissions.includes(requiredPermission);
}

export function hasAnyPermission(
  userPermissions: Permission[],
  requiredPermissions: Permission[]
): boolean {
  return requiredPermissions.some((permission) =>
    hasPermission(userPermissions, permission)
  );
}

export function hasAllPermissions(
  userPermissions: Permission[],
  requiredPermissions: Permission[]
): boolean {
  return requiredPermissions.every((permission) =>
    hasPermission(userPermissions, permission)
  );
}

// Check if user can edit a specific document type
export function canEditDocumentType(
  userPermissions: Permission[],
  documentType: string
): boolean {
  const editPermission = `edit_${documentType}` as Permission;
  return hasPermission(userPermissions, editPermission);
}
