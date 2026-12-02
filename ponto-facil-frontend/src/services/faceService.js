import { FACE } from '../config/constants'

let faceapiPromise = null
let modelsReadyPromise = null

export async function loadFaceApi() {
  if (!faceapiPromise) {
    faceapiPromise = import(/* @vite-ignore */ FACE.MODULE_URL)
  }

  const faceapi = await faceapiPromise

  if (!modelsReadyPromise) {
    modelsReadyPromise = Promise.all([
      faceapi.nets.tinyFaceDetector.loadFromUri(FACE.MODEL_URL),
      faceapi.nets.faceLandmark68Net.loadFromUri(FACE.MODEL_URL),
      faceapi.nets.faceRecognitionNet.loadFromUri(FACE.MODEL_URL),
    ])
  }

  await modelsReadyPromise
  return faceapi
}

export async function getFaceDescriptor(videoElement) {
  const faceapi = await loadFaceApi()
  const detection = await faceapi
    .detectSingleFace(
      videoElement,
      new faceapi.TinyFaceDetectorOptions({ inputSize: 160, scoreThreshold: 0.5 }),
    )
    .withFaceLandmarks()
    .withFaceDescriptor()

  if (!detection?.descriptor) {
    throw new Error('Nenhum rosto foi detectado. Centralize o rosto e tente novamente.')
  }

  return Array.from(detection.descriptor)
}

export async function openCamera(videoElement, constraints = {}) {
  if (!navigator.mediaDevices?.getUserMedia) {
    throw new Error('Este navegador não oferece acesso à câmera.')
  }

  const stream = await navigator.mediaDevices.getUserMedia({
    video: {
      facingMode: 'user',
      width: { ideal: 640 },
      height: { ideal: 480 },
      ...constraints,
    },
    audio: false,
  })

  videoElement.srcObject = stream
  await videoElement.play()
  return stream
}

export function closeCamera(stream) {
  stream?.getTracks?.().forEach((track) => track.stop())
}


export function captureVideoFrame(videoElement, options = {}) {
  if (!videoElement) {
    throw new Error('A câmera não está disponível para capturar a foto.')
  }

  const sourceWidth = Number(videoElement.videoWidth || 0)
  const sourceHeight = Number(videoElement.videoHeight || 0)

  if (!sourceWidth || !sourceHeight) {
    throw new Error('A câmera ainda não está pronta. Aguarde um instante e tente novamente.')
  }

  const maxWidth = Number(options.maxWidth || 640)
  const quality = Number(options.quality ?? 0.72)
  const scale = Math.min(1, maxWidth / sourceWidth)
  const width = Math.max(1, Math.round(sourceWidth * scale))
  const height = Math.max(1, Math.round(sourceHeight * scale))

  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height

  const context = canvas.getContext('2d')
  if (!context) {
    throw new Error('Não foi possível preparar a captura da câmera.')
  }

  context.drawImage(videoElement, 0, 0, width, height)
  return canvas.toDataURL('image/jpeg', quality)
}
