const { DataTypes } = require('sequelize')
const sequelize = require('../../config/database')
const { TIME_RECORD } = require('../../config/constants')

const TerminalSyncReceipt = sequelize.define(
  'TerminalSyncReceipt',
  {
    id: {
      type: DataTypes.INTEGER,
      primaryKey: true,
      autoIncrement: true,
    },
    clientRequestId: {
      type: DataTypes.STRING(100),
      allowNull: false,
    },
    timeRecordId: {
      type: DataTypes.INTEGER,
      allowNull: false,
    },
    employeeId: {
      type: DataTypes.INTEGER,
      allowNull: false,
    },
    method: {
      type: DataTypes.ENUM(TIME_RECORD.METHODS.FACIAL, TIME_RECORD.METHODS.CPF),
      allowNull: false,
    },
    capturedAt: {
      type: DataTypes.DATE,
      allowNull: false,
    },
    wasOffline: {
      type: DataTypes.BOOLEAN,
      allowNull: false,
      defaultValue: false,
    },
  },
  {
    timestamps: true,
    tableName: 'terminal_sync_receipts',
    underscored: true,
    indexes: [
      {
        unique: true,
        fields: ['client_request_id'],
        name: 'uq_terminal_sync_client_request',
      },
      {
        fields: ['time_record_id'],
        name: 'idx_terminal_sync_time_record',
      },
      {
        fields: ['was_offline', 'captured_at'],
        name: 'idx_terminal_sync_offline_captured',
      },
      {
        fields: ['employee_id', 'captured_at'],
        name: 'idx_terminal_sync_employee_captured',
      },
    ],
  }
)

module.exports = TerminalSyncReceipt
