/** An error the app can show as it is. `code` is stable, so the app can branch on it. */
export class AppError extends Error {
  constructor(
    readonly code: string,
    message: string,
    readonly status = 400,
  ) {
    super(message)
  }
}
