const multer = require('multer')
const path = require('path')

const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(
      null,
      path.join(__dirname, '../public/uploads/profiles')
    )
  },

  filename: (req, file, cb) => {
    const uniqueSuffix =
      Date.now() + '-' + Math.round(Math.random() * 1E9)

    cb(
      null,
      `profile-${req.user.id}-${uniqueSuffix}${path.extname(file.originalname)}`
    )
  }
})

const fileFilter = (req, file, cb) => {
  if (file.mimetype.startsWith('image/')) {
    cb(null, true)
  } else {
    const error = new Error('Apenas imagens são permitidas!')
    error.status = 400

    cb(error, false)
  }
}

const upload = multer({
  storage,
  fileFilter,
  limits: {
    fileSize: 4 * 1024 * 1024
  }
})

module.exports = upload