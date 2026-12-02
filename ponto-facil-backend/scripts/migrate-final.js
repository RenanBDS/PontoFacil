require('dotenv').config()

const sequelize = require('../config/database')
const { ALL_PERMISSIONS } = require('../config/permissions')

// Garante que o Sequelize conheça o novo formato da auditoria
require('../modules/audit/auditModel')
require('../config/associations')

async function removeAuditProtection() {
  // Triggers antigos
  await sequelize.query(
    'DROP TRIGGER IF EXISTS audit_logs_block_update'
  )

  await sequelize.query(
    'DROP TRIGGER IF EXISTS audit_logs_block_delete'
  )

  // Triggers novos
  await sequelize.query(
    'DROP TRIGGER IF EXISTS trg_audit_logs_no_update'
  )

  await sequelize.query(
    'DROP TRIGGER IF EXISTS trg_audit_logs_no_delete'
  )
}

async function installAuditProtection() {
  // Remove qualquer versão antiga antes de recriar
  await removeAuditProtection()

  await sequelize.query(`
    CREATE TRIGGER trg_audit_logs_no_update
    BEFORE UPDATE ON audit_logs
    FOR EACH ROW
    SIGNAL SQLSTATE '45000'
      SET MESSAGE_TEXT =
        'Os registros de auditoria são imutáveis.'
  `)

  await sequelize.query(`
    CREATE TRIGGER trg_audit_logs_no_delete
    BEFORE DELETE ON audit_logs
    FOR EACH ROW
    SIGNAL SQLSTATE '45000'
      SET MESSAGE_TEXT =
        'Os registros de auditoria não podem ser excluídos.'
  `)
}

async function run() {
  try {
    console.log(
      'Aplicando atualização estrutural do Ponto Fácil...'
    )

    console.log(
      '1/5 - Removendo temporariamente a proteção da auditoria...'
    )

    await removeAuditProtection()

    console.log(
      '2/5 - Atualizando estrutura das tabelas...'
    )

    await sequelize.sync({
      alter: true,
    })

    console.log(
      '3/5 - Atualizando dados existentes...'
    )

    await sequelize.query(`
      UPDATE users
      SET role = 'master'
      WHERE role = 'admin'
    `)

    await sequelize.query(`
      UPDATE audit_logs
      SET
        actor_name = actor_username,
        actor_type = 'USER'
      WHERE actor_username IS NOT NULL
    `)

    console.log(
      '4/5 - Limpando permissões obsoletas...'
    )

    const placeholders =
      ALL_PERMISSIONS
        .map(() => '?')
        .join(',')

    await sequelize.query(
      `
        DELETE FROM user_permissions
        WHERE permission NOT IN (${placeholders})
      `,
      {
        replacements: ALL_PERMISSIONS,
      }
    )

    console.log(
      '5/5 - Reinstalando proteção da auditoria...'
    )

    await installAuditProtection()

    console.log('')
    console.log('Migração concluída com sucesso!')
    console.log('- Estrutura atualizada')
    console.log('- Usuários admin convertidos para master')
    console.log('- Auditoria atualizada')
    console.log('- Permissões obsoletas removidas')
    console.log('- Proteção de audit_logs instalada')
  } finally {
    await sequelize.close()
  }
}

run().catch((error) => {
  console.error(
    'Falha na migração:',
    error
  )

  process.exitCode = 1
})