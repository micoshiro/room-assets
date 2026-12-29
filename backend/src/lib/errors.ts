import type { FastifyError, FastifySchemaValidationError } from 'fastify'
import type { SchemaErrorDataVar } from 'fastify/types/schema.js'

export class ValidationProblem extends Error implements FastifyError {
  public readonly name = 'ValidationError'
  public readonly code = 'FST_ERR_VALIDATION'
  public readonly statusCode = 400
  public readonly validation: FastifySchemaValidationError[]
  public readonly validationContext: SchemaErrorDataVar

  constructor(
    message: string,
    errors: FastifySchemaValidationError[],
    context: SchemaErrorDataVar,
    options?: ErrorOptions,
  ) {
    super(message, options)
    this.validation = errors
    this.validationContext = context
  }
}

export class AppError extends Error implements FastifyError {
  public readonly name = 'AppError'
  public readonly code: string
  public readonly statusCode: number
  public readonly extra?: Record<string, unknown>

  constructor(
    statusCode: number,
    message: string,
    code = 'APP_ERROR',
    extra?: Record<string, unknown>,
  ) {
    super(message)
    this.statusCode = statusCode
    this.code = code
    this.extra = extra
  }
}
