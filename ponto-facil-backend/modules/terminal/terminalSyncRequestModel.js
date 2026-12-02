const { DataTypes } = require('sequelize')
const sequelize = require('../../config/database')

const TerminalSyncRequest = sequelize.define(
  'TerminalSyncRequest',
  {
    id: {
      type: DataTypes.INTEGER,
      primaryKey: true,
      autoIncrement: true,
    },
    deviceId: {
      type: DataTypes.STRING(100),
      allowNull: false,
    },
    requestedByUserId: {
      type: DataTypes.INTEGER,
      allowNull: false,
    },
    requestedAt: {
      type: DataTypes.DATE,
      allowNull: false,
      defaultValue: DataTypes.NOW,
    },
    handledAt: {
      type: DataTypes.DATE,
      allowNull: true,
    },
  },
  {
    tableName: 'terminal_sync_requests',
    underscored: true,
    timestamps: true,
    indexes: [
      { fields: ['device_id', 'handled_at'], name: 'idx_terminal_sync_request_device_status' },
      { fields: ['requested_at'], name: 'idx_terminal_sync_request_requested_at' },
    ],
  }
)

module.exports = TerminalSyncRequest
