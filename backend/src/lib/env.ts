import { existsSync } from 'node:fs'
import { resolve } from 'node:path'

function loadEnvFile(): void {
  const candidates = [
    process.env.DOTENV_CONFIG_PATH,
    resolve(process.cwd(), '../.env'),
    resolve(process.cwd(), '.env'),
  ].filter((path): path is string => Boolean(path))

  for (const path of candidates) {
    if (!existsSync(path)) continue
    try {
      process.loadEnvFile(path)
      return
    } catch {

    }
  }
}

loadEnvFile()
