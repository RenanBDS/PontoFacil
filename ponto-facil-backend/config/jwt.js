const jwt = require('jsonwebtoken')
require('dotenv').config()

const JWT_SECRET = process.env.JWT_SECRET || 'dev_secret_inseguro'
const JWT_EXPIRES_IN = process.env.JWT_EXPIRES_IN || '7d'
const TERMINAL_EXPIRES_IN = process.env.TERMINAL_JWT_EXPIRES_IN || '7d'

if (!process.env.JWT_SECRET) {
  console.warn('[AVISO] JWT_SECRET não definido no .env. Usando valor inseguro apenas para desenvolvimento.')
}

function generateToken(payload) {
  return jwt.sign(payload, JWT_SECRET, { expiresIn: JWT_EXPIRES_IN })
}

function verifyToken(token) {
  return jwt.verify(token, JWT_SECRET)
}

function generateTerminalToken(payload) {
  return jwt.sign(
    { ...payload, scope: 'terminal' },
    JWT_SECRET,
    { expiresIn: TERMINAL_EXPIRES_IN }
  )
}

function verifyTerminalToken(token) {
  const decoded = jwt.verify(token, JWT_SECRET)
  if (decoded.scope !== 'terminal') {
    throw new Error('Token de terminal inválido.')
  }
  return decoded
}

module.exports = {
  generateToken,
  verifyToken,
  generateTerminalToken,
  verifyTerminalToken,
}
