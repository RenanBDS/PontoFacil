const terminalService = require('./terminalService')
const { success } = require('../../middlewares/apiResponse')

exports.activate = async (req, res) => {
  return success(
    res,
    await terminalService.activateTerminal(req.body.login, req.body.password, req.body.deviceId),
    'Terminal ativado com sucesso!'
  )
}

exports.heartbeat = async (req, res) => {
  return success(
    res,
    await terminalService.updateTerminalHeartbeat(req.terminal, {
      deviceId: req.body.deviceId,
      pendingCount: req.body.pendingCount,
      blockedCount: req.body.blockedCount,
      blockedItems: req.body.blockedItems || [],
      clearedErrorIds: req.body.clearedErrorIds || [],
      lastSyncAt: req.body.lastSyncAt || null,
      handledSyncRequestId: req.body.handledSyncRequestId || 0,
    }),
    'Estado do terminal atualizado.'
  )
}

exports.requestOfflineSync = async (req, res) => {
  const data = await terminalService.requestOfflineSync(req.user, req.body.deviceId || null)
  const message = data.requestedPunches > 0
    ? `Atualização solicitada para ${data.requestedPunches} batida(s) offline.`
    : 'Não há batidas offline aguardando sincronização no momento.'

  return success(res, data, message)
}

exports.dismissOfflineError = async (req, res) => {
  const data = await terminalService.dismissOfflineError(Number(req.params.id), req.user)
  return success(
    res,
    data,
    'Erro offline excluído. O terminal removerá a batida local correspondente no próximo contato com o servidor.'
  )
}

exports.punchCpf = async (req, res) => {
  return success(
    res,
    await terminalService.punchByCpf({
      cpf: req.body.cpf,
      capturedImage: req.body.capturedImage,
      clientRequestId: req.body.clientRequestId,
      capturedAt: req.body.capturedAt,
      offlineQueued: Boolean(req.body.offlineQueued),
    }),
    'Batida por CPF registrada e enviada para validação.',
    201
  )
}

exports.punchFace = async (req, res) => {
  return success(
    res,
    await terminalService.punchByFace({
      descriptor: req.body.descriptor,
      clientRequestId: req.body.clientRequestId,
      capturedAt: req.body.capturedAt,
      offlineQueued: Boolean(req.body.offlineQueued),
    }),
    'Batida facial registrada com sucesso!',
    201
  )
}

exports.deactivate = async (req, res) => {
  await terminalService.deactivateTerminal(req.terminal)
  return success(res, null, 'Terminal desativado com sucesso!')
}
