const { DataTypes } = require('sequelize')
const sequelize = require('../../config/database')

const TerminalStatus = sequelize.define(
  'TerminalStatus',
  {
    id: {
      type: DataTypes.INTEGER,
      primaryKey: true,
      autoIncrement: true,
    },
    deviceId: {
      type: DataTypes.STRING(100),
      allowNull: false,
      unique: 'uq_terminal_status_device',
    },
    label: {
      type: DataTypes.STRING(120),
      allowNull: false,
      defaultValue: 'Terminal de Ponto',
    },
    activatedByUserId: {
      type: DataTypes.INTEGER,
      allowNull: true,
    },
    active: {
      type: DataTypes.BOOLEAN,
      allowNull: false,
      defaultValue: true,
    },
    pendingCount: {
      type: DataTypes.INTEGER,
      allowNull: false,
      defaultValue: 0,
    },
    blockedCount: {
      type: DataTypes.INTEGER,
      allowNull: false,
      defaultValue: 0,
    },
    lastSeenAt: {
      type: DataTypes.DATE,
      allowNull: true,
    },
    lastSyncAt: {
      type: DataTypes.DATE,
      allowNull: true,
    },
    lastRecoveryCount: {
      type: DataTypes.INTEGER,
      allowNull: false,
      defaultValue: 0,
    },
    lastRecoveryAt: {
      type: DataTypes.DATE,
      allowNull: true,
    },
  },
  {
    tableName: 'terminal_statuses',
    underscored: true,
    timestamps: true,
    indexes: [
      { fields: ['active', 'last_seen_at'], name: 'idx_terminal_status_active_seen' },
    ],
  }
)

module.exports = TerminalStatus
