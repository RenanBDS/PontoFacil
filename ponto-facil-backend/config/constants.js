const ROLES = Object.freeze({
  MASTER: 'master',
  LEGACY_ADMIN: 'admin',
  RH: 'rh',
  MANAGER: 'manager',
})

const DEPARTMENTS = Object.freeze([
  'Administrativo',
  'Comercial',
  'Financeiro',
  'Recursos Humanos',
  'Tecnologia',
  'Operacional',
])

const PAGINATION = Object.freeze({
  DEFAULT_PAGE: 1,
  DEFAULT_LIMIT: 20,
  MAX_LIMIT: 100,
})

const VALIDATION = Object.freeze({
  USERNAME_MIN: 3,
  USERNAME_MAX: 20,
  PASSWORD_MIN: 6,
  FULL_NAME_MAX: 150,
  POSITION_MAX: 120,
  REASON_MIN: 5,
  REASON_MAX: 500,
})

const TIME_RECORD = Object.freeze({
  METHODS: Object.freeze({
    FACIAL: 'facial',
    CPF: 'cpf',
    MANUAL: 'manual',
  }),
  STATUS: Object.freeze({
    CONFIRMED: 'confirmed',
    PENDING: 'pending',
    REJECTED: 'rejected',
  }),
  FACE_MATCH_THRESHOLD: 0.55,
})

const VALIDATION_STATUS = Object.freeze({
  PENDING: 'pending',
  APPROVED: 'approved',
  REJECTED: 'rejected',
})

const AUDIT = Object.freeze({
  ACTOR_TYPES: Object.freeze({
    USER: 'USER',
    EMPLOYEE: 'EMPLOYEE',
    TERMINAL: 'TERMINAL',
    SYSTEM: 'SYSTEM',
  }),
  ACTIONS: Object.freeze({
    CREATE: 'CREATE',
    UPDATE: 'UPDATE',
    BLOCK: 'BLOCK',
    UNBLOCK: 'UNBLOCK',
    ROLE_CHANGE: 'ROLE_CHANGE',
    PERMISSIONS_CHANGE: 'PERMISSIONS_CHANGE',
    LOGIN: 'LOGIN',
    LOGOUT: 'LOGOUT',
    TIME_RECORD_MANUAL: 'TIME_RECORD_MANUAL',
    TIME_RECORD_CPF: 'TIME_RECORD_CPF',
    TIME_RECORD_FACIAL: 'TIME_RECORD_FACIAL',
    VALIDATION_APPROVE: 'VALIDATION_APPROVE',
    VALIDATION_REJECT: 'VALIDATION_REJECT',
    FACE_ENROLL: 'FACE_ENROLL',
    TERMINAL_ACTIVATE: 'TERMINAL_ACTIVATE',
    TERMINAL_DEACTIVATE: 'TERMINAL_DEACTIVATE',
    OFFLINE_ERROR_REPORTED: 'OFFLINE_ERROR_REPORTED',
    OFFLINE_ERROR_DELETE: 'OFFLINE_ERROR_DELETE',
  }),
})

module.exports = {
  ROLES,
  DEPARTMENTS,
  PAGINATION,
  VALIDATION,
  TIME_RECORD,
  VALIDATION_STATUS,
  AUDIT,
}
