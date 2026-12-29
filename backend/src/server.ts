import './lib/env.js'
import { inspect } from 'node:util'
import { buildApp } from './app.js'

function describeError(error: unknown) {
  if (error instanceof Error) {
    const meta: Record<string, unknown> = {}
    const nodeError = error as NodeJS.ErrnoException & { cause?: unknown }
    if (nodeError.code !== undefined) meta.code = nodeError.code
    if (nodeError.errno !== undefined) meta.errno = nodeError.errno
    if (nodeError.syscall !== undefined) meta.syscall = nodeError.syscall
    if (nodeError.cause !== undefined) meta.cause = nodeError.cause
    return { error, meta: Object.keys(meta).length ? meta : undefined }
  }

  const preview = inspect(error, { depth: 6 })
  return {
    error: new Error(`Non-Error thrown: ${preview}`),
    meta: { thrownType: typeof error, thrownPreview: preview },
  }
}

async function main() {
  const app = await buildApp()

  const port = Number(process.env.PORT ?? 3000)
  const host = process.env.HOST ?? '0.0.0.0'

  let closing = false
  const shutdown = async (reason: string, error?: unknown) => {
    if (closing) return
    closing = true

    if (error !== undefined) {
      const { error: normalized, meta } = describeError(error)
      app.log.fatal({ err: normalized, meta }, `fatal: ${reason}`)
    } else {
      app.log.info({ reason }, 'Shutting down...')
    }

    try {
      await app.close()
    } finally {
      process.exit(error !== undefined ? 1 : 0)
    }
  }

  process.once('SIGINT', () => void shutdown('SIGINT'))
  process.once('SIGTERM', () => void shutdown('SIGTERM'))
  process.once('unhandledRejection', (reason) => void shutdown('unhandledRejection', reason))
  process.once('uncaughtException', (error) => void shutdown('uncaughtException', error))

  try {
    await app.listen({ port, host })
  } catch (error) {
    const { error: normalized, meta } = describeError(error)
    console.error('Failed to start application:', normalized)
    if (meta) console.error('Error details:', meta)
    process.exit(1)
  }
}

void main()
