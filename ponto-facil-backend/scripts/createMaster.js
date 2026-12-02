require('dotenv').config()
const sequelize = require('../config/database')
require('../config/associations')
const User = require('../modules/user/userModel')
const passwordService = require('../services/passwordService')
const auditService = require('../modules/audit/auditService')
const { AUDIT } = require('../config/constants')

async function run() {
  const [username, email, password, ...fullNameParts] = process.argv.slice(2)
  const fullName = fullNameParts.join(' ') || 'Usuário Master'

  if (!username || !email || !password) {
    console.log('Uso: node scripts/createMaster.js <usuario> <email> <senha> [Nome Completo]')
    process.exitCode = 1
    return
  }

  await sequelize.sync()

  const existing = await User.findOne({ where: { username } })

  if (existing) {
    await sequelize.transaction(async (transaction) => {
      const oldData = existing.toJSON()
      await existing.update({ role: 'master', isBlocked: false }, { transaction })
      await auditService.logEvent({
        actorType: AUDIT.ACTOR_TYPES.SYSTEM,
        actorName: 'Script createMaster',
        action: AUDIT.ACTIONS.ROLE_CHANGE,
        entityType: 'User',
        entityId: existing.id,
        oldData,
        newData: existing,
        reason: 'Promoção para master via script de bootstrap.',
        transaction,
      })
    })
    console.log(`Usuário ${username} promovido para master.`)
    return
  }

  const passwordHash = await passwordService.hash(password)

  await sequelize.transaction(async (transaction) => {
    const user = await User.create(
      {
        username,
        email,
        password: passwordHash,
        fullName,
        role: 'master',
        isBlocked: false,
      },
      { transaction }
    )

    await auditService.logEvent({
      actorType: AUDIT.ACTOR_TYPES.SYSTEM,
      actorName: 'Script createMaster',
      action: AUDIT.ACTIONS.CREATE,
      entityType: 'User',
      entityId: user.id,
      oldData: null,
      newData: user,
      reason: 'Criação do primeiro usuário master.',
      transaction,
    })
  })

  console.log(`Usuário master ${username} criado com sucesso.`)
}

run()
  .catch((error) => {
    console.error(error)
    process.exitCode = 1
  })
  .finally(() => sequelize.close())
