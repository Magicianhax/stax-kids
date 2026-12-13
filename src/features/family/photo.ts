import { randomUUID } from 'expo-crypto'
import { File, Paths } from 'expo-file-system'
import * as ImagePicker from 'expo-image-picker'

/** Photos stay on this phone, and are deleted as soon as a parent has looked at them. */
export async function takePhoto(): Promise<string | undefined> {
  const permission = await ImagePicker.requestCameraPermissionsAsync()
  if (!permission.granted) throw new Error('Allow the camera in Settings to take a photo.')
  const result = await ImagePicker.launchCameraAsync({ mediaTypes: ['images'], quality: 0.5 })
  const asset = result.canceled ? undefined : result.assets[0]
  if (!asset) return undefined
  const destination = new File(Paths.document, `chore-${randomUUID()}.jpg`)
  await new File(asset.uri).copy(destination)
  return destination.uri
}

export function deletePhoto(uri: string | undefined) {
  if (!uri) return
  const file = new File(uri)
  if (file.exists) file.delete()
}
