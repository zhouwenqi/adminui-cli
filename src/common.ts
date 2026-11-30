import {CliError,ErrorDetail} from './types';

export function toCliError(
  code: string,
  message: string,
  cause?: unknown,
  suggestion?: string
): CliError {
  if (cause instanceof CliError) {
    return cause;
  }

  const detail = cause instanceof Error ? cause.message : cause ? String(cause) : '';
  const fullMessage = detail ? `${message}: ${detail}` : message;

  const details: ErrorDetail[] | undefined =
    detail || suggestion
      ? [
          {
            ...(detail ? { reason: detail } : {}),
            ...(suggestion ? { suggestion } : {}),
          },
        ]
      : undefined;

  return new CliError(code, fullMessage, { details });
}