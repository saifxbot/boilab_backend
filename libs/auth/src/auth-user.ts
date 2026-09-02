export interface AuthUser {
  sub: string;
  email?: string;
  groups: string[];
  /**
   * Populated only from trusted server-side RBAC resolution when granular
   * permissions are enabled. Never accept this from request bodies/headers.
   */
  permissions?: string[];
  tokenUse: 'access';
  claims: Record<string, unknown>;
}
