const multer = require('multer')
const path = require('path')

const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(
      null,
      path.join(
        __dirname,
        '../public/uploads/employees'
      )
    )
  },

  filename: (req, file, cb) => {
    const extension = path.extname(file.originalname)

    const uniqueName =
      `employee-${Date.now()}-${Math.round(
        Math.random() * 1e9
      )}${extension}`

    cb(null, uniqueName)
  },
})

const fileFilter = (req, file, cb) => {
  const allowedTypes = [
    'image/jpeg',
    'image/png',
    'image/webp',
  ]

  if (!allowedTypes.includes(file.mimetype)) {
    const error = new Error(
      'Envie apenas arquivos de imagem.'
    )

    error.status = 400

    return cb(error, false)
  }

  cb(null, true)
}

const employeeMulter = multer({
  storage,
  fileFilter,
  limits: {
    fileSize: 4 * 1024 * 1024,
  },
})

module.exports = employeeMulter