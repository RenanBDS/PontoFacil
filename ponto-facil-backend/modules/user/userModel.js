const { DataTypes } = require('sequelize')
const sequelize = require('../../config/database')

const User = sequelize.define(
  'User',
  {
    id: {
      type: DataTypes.INTEGER,
      primaryKey: true,
      autoIncrement: true,
    },
    username: {
      type: DataTypes.STRING,
      allowNull: false,
      unique: 'idx_unique_username',
    },
    email: {
      type: DataTypes.STRING,
      allowNull: false,
      unique: 'idx_unique_email',
      validate: { isEmail: true },
    },
    password: {
      type: DataTypes.STRING,
      allowNull: false,
    },
    fullName: {
      type: DataTypes.STRING,
      allowNull: true,
    },
    profilePicture: {
      type: DataTypes.STRING,
      allowNull: true,
      defaultValue: 'default-profile.png',
    },
    isBlocked: {
      type: DataTypes.BOOLEAN,
      allowNull: false,
      defaultValue: false,
    },
    role: {
      // admin é mantido temporariamente para migração dos dados antigos.
      type: DataTypes.ENUM('master', 'admin', 'rh', 'manager'),
      allowNull: false,
      defaultValue: 'rh',
    },
  },
  {
    timestamps: true,
    tableName: 'users',
    indexes: [
      { unique: true, fields: ['username'], name: 'idx_unique_username' },
      { unique: true, fields: ['email'], name: 'idx_unique_email' },
      { fields: ['role'], name: 'idx_users_role' },
      { fields: ['is_blocked'], name: 'idx_users_blocked' },
    ],
  }
)

module.exports = User
