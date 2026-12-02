const { DataTypes } = require('sequelize')
const sequelize = require('../../config/database')
const { AUDIT } = require('../../config/constants')

const AuditLog = sequelize.define(
  'AuditLog',
  {
    id: {
      type: DataTypes.INTEGER,
      primaryKey: true,
      autoIncrement: true,
    },
    actorType: {
      type: DataTypes.ENUM(...Object.values(AUDIT.ACTOR_TYPES)),
      allowNull: false,
      defaultValue: AUDIT.ACTOR_TYPES.USER,
    },
    actorUserId: {
      type: DataTypes.INTEGER,
      allowNull: true,
    },
    actorEmployeeId: {
      type: DataTypes.INTEGER,
      allowNull: true,
    },
    actorUsername: {
      type: DataTypes.STRING,
      allowNull: true,
    },
    actorName: {
      type: DataTypes.STRING,
      allowNull: false,
      defaultValue: 'Sistema',
    },
    action: {
      type: DataTypes.STRING(100),
      allowNull: false,
    },
    entityType: {
      type: DataTypes.STRING(100),
      allowNull: false,
    },
    entityId: {
      type: DataTypes.STRING(100),
      allowNull: true,
    },
    oldData: {
      type: DataTypes.JSON,
      allowNull: true,
    },
    newData: {
      type: DataTypes.JSON,
      allowNull: true,
    },
    reason: {
      type: DataTypes.TEXT,
      allowNull: true,
    },
  },
  {
    tableName: 'audit_logs',
    underscored: true,
    timestamps: true,
    updatedAt: false,
    indexes: [
      { name: 'idx_audit_logs_created_at', fields: ['created_at'] },
      { name: 'idx_audit_logs_entity', fields: ['entity_type', 'entity_id'] },
      { name: 'idx_audit_logs_actor_user', fields: ['actor_user_id'] },
      { name: 'idx_audit_logs_actor_employee', fields: ['actor_employee_id'] },
      { name: 'idx_audit_logs_action', fields: ['action'] },
    ],
  }
)

module.exports = AuditLog
