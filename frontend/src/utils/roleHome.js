const HOME_PATH_BY_ROLE = [
  ['platform_admin', '/platform/dashboard'],
  ['admin', '/admin/dashboard'],
  ['lawyer', '/lawyer/dashboard'],
  ['secretary', '/secretary/dashboard'],
  ['client', '/client/dashboard'],
  ['platform_client', '/portal/dashboard']
];

export function getHomePath(roles = []) {
  const match = HOME_PATH_BY_ROLE.find(([role]) => roles.includes(role));
  return match ? match[1] : null;
}
