const { DataTypes } = require('sequelize')
const sequelize = require('../../config/database')

const TerminalOfflineError = sequelize.define(
  'TerminalOfflineError',
  {
    id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
    deviceId: { type: DataTypes.STRING(100), allowNull: false },
    clientRequestId: { type: DataTypes.STRING(100), allowNull: false, unique: 'uq_terminal_offline_error_request' },
    method: { type: DataTypes.STRING(20), allowNull: false },
    capturedAt: { type: DataTypes.DATE, allowNull: false },
    attempts: { type: DataTypes.INTEGER, allowNull: false, defaultValue: 0 },
    errorMessage: { type: DataTypes.TEXT, allowNull: false },
    cpfSuffix: { type: DataTypes.STRING(2), allowNull: true },
    firstReportedAt: { type: DataTypes.DATE, allowNull: false, defaultValue: DataTypes.NOW },
    lastReportedAt: { type: DataTypes.DATE, allowNull: false, defaultValue: DataTypes.NOW },
    dismissedAt: { type: DataTypes.DATE, allowNull: true },
    dismissedByUserId: { type: DataTypes.INTEGER, allowNull: true },
    terminalClearedAt: { type: DataTypes.DATE, allowNull: true },
  },
  {
    tableName: 'terminal_offline_errors',
    underscored: true,
    timestamps: true,
    indexes: [
      { fields: ['device_id', 'dismissed_at'], name: 'idx_terminal_offline_error_device_status' },
      { fields: ['dismissed_at', 'last_reported_at'], name: 'idx_terminal_offline_error_active' },
    ],
  }
)

module.exports = TerminalOfflineError
