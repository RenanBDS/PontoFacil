const fs = require('fs/promises')
const path = require('path')

const uploadsDirectory = path.resolve(
  __dirname,
  '../public/uploads'
)

async function removeRejectedUploads(req) {
  const files = []

  // Upload de um único arquivo.
  if (req.file) {
    files.push(req.file)
  }

  // Upload de vários arquivos.
  if (Array.isArray(req.files)) {
    files.push(...req.files)
  } else if (req.files) {
    for (const fieldFiles of Object.values(req.files)) {
      if (Array.isArray(fieldFiles)) {
        files.push(...fieldFiles)
      }
    }
  }

  for (const file of files) {
    if (!file.path) {
      continue
    }

    const filePath = path.resolve(file.path)

    const relativePath = path.relative(
      uploadsDirectory,
      filePath
    )

    // Só permite remover arquivos dentro de uploads.
    if (
      !relativePath ||
      relativePath === '..' ||
      relativePath.startsWith(`..${path.sep}`) ||
      path.isAbsolute(relativePath)
    ) {
      continue
    }

    try {
      await fs.unlink(filePath)
    } catch (error) {
      // Se o arquivo já foi removido, não há mais nada a limpar.
      if (error.code !== 'ENOENT') {
        console.error(
          'Erro ao remover upload rejeitado:',
          error
        )
      }
    }
  }
}

module.exports = removeRejectedUploads