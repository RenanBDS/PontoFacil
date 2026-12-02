const { DataTypes } = require('sequelize')
const sequelize = require('../../config/database')
const User = require('./userModel')
const { ALL_PERMISSIONS } = require('../../config/permissions')

const UserPermission = sequelize.define(
  'UserPermission',
  {
    id: {
      type: DataTypes.INTEGER,
      primaryKey: true,
      autoIncrement: true,
    },

    userId: {
      type: DataTypes.INTEGER,
      allowNull: false,
      references: {
        model: User,
        key: 'id',
      },
      onDelete: 'RESTRICT',
      onUpdate: 'CASCADE',
    },

    permission: {
      type: DataTypes.STRING(100),
      allowNull: false,
      validate: {
        isIn: [ALL_PERMISSIONS],
      },
    },
  },
  {
    tableName: 'user_permissions',
    underscored: true,
    timestamps: true,

    indexes: [
      {
        name: 'uq_user_permissions_user_permission',
        unique: true,
        fields: ['user_id', 'permission'],
      },
    ],
  }
)

module.exports = UserPermission