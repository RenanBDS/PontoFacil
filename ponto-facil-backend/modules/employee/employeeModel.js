const { DataTypes } = require('sequelize')
const sequelize = require('../../config/database')

const Employee = sequelize.define(
  'Employee',
  {
    id: {
      type: DataTypes.INTEGER,
      autoIncrement: true,
      primaryKey: true,
    },
    fullName: {
      type: DataTypes.STRING(150),
      allowNull: false,
    },
    cpf: {
      type: DataTypes.STRING(11),
      allowNull: false,
      unique: true,
    },
    profilePicture: {
      type: DataTypes.STRING,
      allowNull: false,
      defaultValue: 'default-employee.jpg',
    },
    department: {
      type: DataTypes.STRING(100),
      allowNull: true,
    },
    position: {
      type: DataTypes.STRING(120),
      allowNull: true,
    },
    managerId: {
      type: DataTypes.INTEGER,
      allowNull: true,
    },
    faceDescriptor: {
      type: DataTypes.JSON,
      allowNull: true,
    },
    isActive: {
      type: DataTypes.BOOLEAN,
      allowNull: false,
      defaultValue: true,
    },
  },
  {
    tableName: 'employees',
    underscored: true,
    timestamps: true,
    indexes: [
      { unique: true, fields: ['cpf'], name: 'idx_unique_employee_cpf' },
      { fields: ['manager_id'], name: 'idx_employees_manager' },
      { fields: ['department'], name: 'idx_employees_department' },
      { fields: ['is_active'], name: 'idx_employees_active' },
    ],
  }
)

module.exports = Employee
