const { DataTypes } = require('sequelize')
const sequelize = require('../../config/database')
const { VALIDATION_STATUS } = require('../../config/constants')

const Validation = sequelize.define(
  'Validation',
  {
    id: {
      type: DataTypes.INTEGER,
      primaryKey: true,
      autoIncrement: true,
    },
    timeRecordId: {
      type: DataTypes.INTEGER,
      allowNull: false,
      unique: true,
    },
    employeeId: {
      type: DataTypes.INTEGER,
      allowNull: false,
    },
    status: {
      type: DataTypes.ENUM(...Object.values(VALIDATION_STATUS)),
      allowNull: false,
      defaultValue: VALIDATION_STATUS.PENDING,
    },
    reason: {
      type: DataTypes.TEXT,
      allowNull: true,
    },
    reviewedByUserId: {
      type: DataTypes.INTEGER,
      allowNull: true,
    },
    reviewedAt: {
      type: DataTypes.DATE,
      allowNull: true,
    },
    reviewNote: {
      type: DataTypes.TEXT,
      allowNull: true,
    },
  },
  {
    tableName: 'validations',
    underscored: true,
    timestamps: true,
    indexes: [
      { fields: ['status'], name: 'idx_validations_status' },
      { fields: ['employee_id'], name: 'idx_validations_employee' },
      { unique: true, fields: ['time_record_id'], name: 'uq_validation_time_record' },
    ],
  }
)

module.exports = Validation
