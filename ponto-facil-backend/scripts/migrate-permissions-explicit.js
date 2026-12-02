require('dotenv').config()

const sequelize = require('../config/database')
const User = require('../modules/user/userModel')
const UserPermission = require('../modules/user/userPermissionModel')
const {
  ALL_PERMISSIONS,
  getRoleDefaultPermissions,
  normalizeRole,
} = require('../config/permissions')

async function run() {
  try {
    console.log('Convertendo permissões para o modo explícito...')

    const users = await User.findAll({
      attributes: ['id', 'username', 'role'],
      order: [['id', 'ASC']],
    })

    for (const user of users) {
      const role = normalizeRole(user.role)

      if (role === 'master') {
        console.log(`${user.username}: Master (acesso total, sem migração).`)
        continue
      }

      const existingRows = await UserPermission.findAll({
        where: { userId: user.id },
        attributes: ['permission'],
      })

      const existingPermissions = existingRows.map((row) => row.permission)
      const defaultPermissions = getRoleDefaultPermissions(role)

      const explicitPermissions = [
        ...new Set([
          ...defaultPermissions,
          ...existingPermissions,
        ]),
      ].filter((permission) => ALL_PERMISSIONS.includes(permission))

      await sequelize.transaction(async (transaction) => {
        await UserPermission.destroy({
          where: { userId: user.id },
          transaction,
        })

        if (explicitPermissions.length > 0) {
          await UserPermission.bulkCreate(
            explicitPermissions.map((permission) => ({
              userId: user.id,
              permission,
            })),
            { transaction, validate: true }
          )
        }
      })

      console.log(
        `${user.username}: ${explicitPermissions.length} permissões explícitas.`
      )
    }

    console.log('Migração de permissões concluída com sucesso.')
    console.log('A partir de agora, o Master pode remover ou adicionar qualquer permissão.')
  } finally {
    await sequelize.close()
  }
}

run().catch((error) => {
  console.error('Falha na migração de permissões:', error)
  process.exitCode = 1
})
