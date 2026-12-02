const express = require('express')
const path = require('path')
const logger = require('morgan')
const cors = require('cors')
require('dotenv').config()

const indexRouter = require('./routes/index')
const userRoutes = require('./modules/user/userRoutes')
const employeeRoutes = require('./modules/employee/employeeRoutes')
const auditRoutes = require('./modules/audit/auditRoutes')
const timeRecordRoutes = require('./modules/timeRecord/timeRecordRoutes')
const validationRoutes = require('./modules/validation/validationRoutes')
const dashboardRoutes = require('./modules/dashboard/dashboardRoutes')
const terminalRoutes = require('./modules/terminal/terminalRoutes')
const adminRoutes = require('./modules/admin/adminRoutes')
const reportRoutes = require('./modules/report/reportRoutes')
const errorHandler = require('./middlewares/errorHandler')

require('./config/associations')

const app = express()

const configuredOrigins = (process.env.CORS_ORIGIN || '')
  .split(',')
  .map((origin) => origin.trim())
  .filter(Boolean)

function isPrivateDevelopmentOrigin(origin) {
  if (!origin) return true
  if (/^https?:\/\/localhost(?::\d+)?$/.test(origin)) return true
  if (/^https?:\/\/127\.0\.0\.1(?::\d+)?$/.test(origin)) return true
  if (/^https?:\/\/192\.168\.\d+\.\d+(?::\d+)?$/.test(origin)) return true
  if (/^https?:\/\/10\.\d+\.\d+\.\d+(?::\d+)?$/.test(origin)) return true
  if (/^https?:\/\/172\.(1[6-9]|2\d|3[01])\.\d+\.\d+(?::\d+)?$/.test(origin)) return true
  return false
}

app.use(
  cors({
    origin(origin, callback) {
      if (configuredOrigins.includes(origin) || isPrivateDevelopmentOrigin(origin)) {
        return callback(null, true)
      }
      return callback(new Error('Origem não autorizada pelo CORS.'))
    },
  })
)
app.use(logger('dev'))
app.use(express.json({ limit: '2mb' }))
app.use(express.urlencoded({ extended: false, limit: '2mb' }))
app.use('/uploads', express.static(path.join(__dirname, 'public/uploads')))

app.use('/api', indexRouter)
app.use('/api', userRoutes)
app.use('/api', employeeRoutes)
app.use('/api', timeRecordRoutes)
app.use('/api', validationRoutes)
app.use('/api', dashboardRoutes)
app.use('/api', auditRoutes)
app.use('/api', terminalRoutes)
app.use('/api', adminRoutes)
app.use('/api', reportRoutes)

app.use((req, res) => {
  return res.status(404).json({
    success: false,
    message: 'Rota não encontrada.',
    errors: [],
  })
})

app.use(errorHandler)

const sequelize = require('./config/database')
sequelize
  .sync()
  .then(() => console.log('Banco de dados sincronizado!'))
  .catch((err) => console.error('Erro ao sincronizar banco:', err))

module.exports = app
