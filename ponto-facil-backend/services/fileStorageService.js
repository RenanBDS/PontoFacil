const fs = require('fs')
const path = require('path')

function resolveUploadPath(folder, filename) {
  return path.join(__dirname, '..', 'public', 'uploads', folder, filename)
}

function saveDataUrlImage(folder, dataUrl, prefix = 'capture') {
  if (typeof dataUrl !== 'string') {
    throw new Error('Imagem capturada inválida.')
  }

  const match = dataUrl.match(/^data:image\/(jpeg|jpg|png|webp);base64,([A-Za-z0-9+/=]+)$/)
  if (!match) {
    throw new Error('Formato da imagem capturada inválido.')
  }

  const type = match[1].toLowerCase()
  const extension = type === 'jpeg' || type === 'jpg' ? 'jpg' : type
  const buffer = Buffer.from(match[2], 'base64')

  if (!buffer.length || buffer.length > 1.5 * 1024 * 1024) {
    throw new Error('A imagem capturada excede o tamanho permitido.')
  }

  const safePrefix = String(prefix || 'capture').replace(/[^a-zA-Z0-9_-]/g, '-')
  const filename = `${safePrefix}-${Date.now()}-${Math.round(Math.random() * 1e9)}.${extension}`
  const folderPath = path.join(__dirname, '..', 'public', 'uploads', folder)
  const filePath = path.join(folderPath, filename)

  fs.mkdirSync(folderPath, { recursive: true })
  fs.writeFileSync(filePath, buffer)

  return filename
}

function removeUpload(folder, filename, defaultFilenames = []) {
  if (!filename || defaultFilenames.includes(filename)) {
    return false
  }

  const filePath = resolveUploadPath(folder, filename)

  try {
    fs.unlinkSync(filePath)
    return true
  } catch (error) {
    if (error.code !== 'ENOENT') {
      console.error(`Erro ao remover arquivo ${filePath}:`, error)
    }
    return false
  }
}

module.exports = {
  resolveUploadPath,
  saveDataUrlImage,
  removeUpload,
}
