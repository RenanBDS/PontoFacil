const { DataTypes } = require('sequelize')
const sequelize = require('../../config/database')
const { TIME_RECORD } = require('../../config/constants')

const TimeRecord = sequelize.define(
  'TimeRecord',
  {
    id: {
      type: DataTypes.INTEGER,
      primaryKey: true,
      autoIncrement: true,
    },
    employeeId: {
      type: DataTypes.INTEGER,
      allowNull: false,
    },
    capturedAt: {
      type: DataTypes.DATE,
      allowNull: false,
    },
    method: {
      type: DataTypes.ENUM(...Object.values(TIME_RECORD.METHODS)),
      allowNull: false,
    },
    status: {
      type: DataTypes.ENUM(...Object.values(TIME_RECORD.STATUS)),
      allowNull: false,
      defaultValue: TIME_RECORD.STATUS.CONFIRMED,
    },
    capturedPicture: {
      type: DataTypes.STRING,
      allowNull: true,
    },
    createdByUserId: {
      type: DataTypes.INTEGER,
      allowNull: true,
    },
    reason: {
      type: DataTypes.TEXT,
      allowNull: true,
    },
  },
  {
    timestamps: true,
    tableName: 'time_records',
    underscored: true,
    indexes: [
      { fields: ['employee_id'], name: 'idx_time_records_employee' },
      { fields: ['captured_at'], name: 'idx_time_records_captured_at' },
      { fields: ['status'], name: 'idx_time_records_status' },
      { fields: ['employee_id', 'captured_at'], name: 'idx_time_records_employee_date' },
    ],
  }
)

module.exports = TimeRecord
