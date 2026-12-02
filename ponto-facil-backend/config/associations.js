const User = require('../modules/user/userModel')
const UserPermission = require('../modules/user/userPermissionModel')
const Employee = require('../modules/employee/employeeModel')
const TimeRecord = require('../modules/timeRecord/timeRecordModel')
const Validation = require('../modules/validation/validationModel')

Employee.belongsTo(User, {
  foreignKey: 'managerId',
  as: 'manager',
})
User.hasMany(Employee, {
  foreignKey: 'managerId',
  as: 'managedEmployees',
})

UserPermission.belongsTo(User, {
  foreignKey: 'userId',
  as: 'user',
})
User.hasMany(UserPermission, {
  foreignKey: 'userId',
  as: 'permissionRows',
})

TimeRecord.belongsTo(Employee, {
  foreignKey: 'employeeId',
  as: 'employee',
})
Employee.hasMany(TimeRecord, {
  foreignKey: 'employeeId',
  as: 'timeRecords',
})

TimeRecord.belongsTo(User, {
  foreignKey: 'createdByUserId',
  as: 'createdBy',
})
User.hasMany(TimeRecord, {
  foreignKey: 'createdByUserId',
  as: 'createdTimeRecords',
})

Validation.belongsTo(TimeRecord, {
  foreignKey: 'timeRecordId',
  as: 'timeRecord',
})
TimeRecord.hasOne(Validation, {
  foreignKey: 'timeRecordId',
  as: 'validation',
})

Validation.belongsTo(Employee, {
  foreignKey: 'employeeId',
  as: 'employee',
})
Employee.hasMany(Validation, {
  foreignKey: 'employeeId',
  as: 'validations',
})

Validation.belongsTo(User, {
  foreignKey: 'reviewedByUserId',
  as: 'reviewedBy',
})
User.hasMany(Validation, {
  foreignKey: 'reviewedByUserId',
  as: 'reviewedValidations',
})

module.exports = {
  User,
  UserPermission,
  Employee,
  TimeRecord,
  Validation,
}
