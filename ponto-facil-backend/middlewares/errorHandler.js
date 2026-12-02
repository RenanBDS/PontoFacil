const { error } = require('./apiResponse')
const removeRejectedUploads = require('./removeRejectedUploads')

module.exports = async (err, req, res, next) => {
    const uploadCommitted =
        req.uploadCommitted || err.uploadCommitted

    if (!uploadCommitted) {
        await removeRejectedUploads(req)
    }

    console.error(err)

    if (res.headersSent) {
        return next(err)
    }

    let statusCode = err.status || 500
    let message = err.message || 'Ocorreu um erro inesperado.'
    let errors = err.errors || []

    if (err.name === 'SequelizeUniqueConstraintError') {
        statusCode = 409
        message = 'Já existe um cadastro com os dados únicos informados.'
        errors = []
    } else if (err.name === 'SequelizeValidationError') {
        statusCode = 400
        message = 'Verifique os dados informados.'
        errors = []
    } else if (err.code === 'LIMIT_FILE_SIZE') {
        statusCode = 413
        message = 'A imagem deve ter no máximo 4 MB.'
        errors = []
    } else if (err.name === 'MulterError') {
        statusCode = 400
        message =
            'Não foi possível receber a imagem. Verifique o campo e a quantidade de arquivos.'
        errors = []
    }

    return error(
        res,
        message,
        statusCode,
        errors
    )
}