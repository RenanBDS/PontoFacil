const PERMISSIONS = Object.freeze({
  DASHBOARD_READ: 'dashboard.read',

  EMPLOYEES_READ: 'employees.read',
  EMPLOYEES_CREATE: 'employees.create',
  EMPLOYEES_UPDATE: 'employees.update',

  TIME_RECORDS_READ: 'timeRecords.read',
  TIME_RECORDS_CREATE_MANUAL: 'timeRecords.createManual',
  TIME_RECORDS_REQUEST_CORRECTION: 'timeRecords.requestCorrection',

  VALIDATIONS_READ: 'validations.read',
  VALIDATIONS_APPROVE: 'validations.approve',

  REPORTS_READ: 'reports.read',

  AUDIT_READ: 'audit.read',

  USERS_READ: 'users.read',
  USERS_CREATE: 'users.create',
  USERS_UPDATE: 'users.update',
  USERS_BLOCK: 'users.block',
  USERS_PERMISSIONS: 'users.permissions',

  SETTINGS_MANAGE: 'settings.manage',
})

const ALL_PERMISSIONS = Object.freeze(
  Object.values(PERMISSIONS)
)

/*
 * As permissões abaixo são apenas presets de criação/troca de perfil.
 * Depois de gravadas no usuário, o Master pode marcar ou desmarcar
 * qualquer permissão individualmente.
 */
const ROLE_DEFAULT_PERMISSIONS = Object.freeze({
  rh: Object.freeze([
    PERMISSIONS.DASHBOARD_READ,
    PERMISSIONS.EMPLOYEES_READ,
    PERMISSIONS.EMPLOYEES_CREATE,
    PERMISSIONS.EMPLOYEES_UPDATE,
    PERMISSIONS.TIME_RECORDS_READ,
    PERMISSIONS.TIME_RECORDS_CREATE_MANUAL,
    PERMISSIONS.TIME_RECORDS_REQUEST_CORRECTION,
    PERMISSIONS.VALIDATIONS_READ,
    PERMISSIONS.VALIDATIONS_APPROVE,
    PERMISSIONS.REPORTS_READ,
  ]),
  manager: Object.freeze([
    PERMISSIONS.DASHBOARD_READ,
    PERMISSIONS.EMPLOYEES_READ,
    PERMISSIONS.TIME_RECORDS_READ,
    PERMISSIONS.TIME_RECORDS_REQUEST_CORRECTION,
    PERMISSIONS.VALIDATIONS_READ,
    PERMISSIONS.VALIDATIONS_APPROVE,
    PERMISSIONS.REPORTS_READ,
  ]),
})

function normalizeRole(role) {
  return role === 'admin' ? 'master' : role
}

function getRoleDefaultPermissions(role) {
  const normalizedRole = normalizeRole(role)

  if (normalizedRole === 'master') {
    return [...ALL_PERMISSIONS]
  }

  return [...(ROLE_DEFAULT_PERMISSIONS[normalizedRole] || [])]
}

/*
 * Para Master o acesso continua total.
 * Para RH/Gestor, a lista gravada em user_permissions é a verdade.
 */
function getEffectivePermissions(role, storedPermissions = []) {
  if (normalizeRole(role) === 'master') {
    return [...ALL_PERMISSIONS]
  }

  return [
    ...new Set(
      storedPermissions.filter((permission) =>
        ALL_PERMISSIONS.includes(permission)
      )
    ),
  ]
}

module.exports = {
  PERMISSIONS,
  ALL_PERMISSIONS,
  ROLE_DEFAULT_PERMISSIONS,
  normalizeRole,
  getRoleDefaultPermissions,
  getEffectivePermissions,
}
