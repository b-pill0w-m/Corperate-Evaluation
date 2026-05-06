export class AccessDomainError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "AccessDomainError";
  }
}

export class AccessValidationError extends AccessDomainError {
  constructor(message: string) {
    super(message);
    this.name = "AccessValidationError";
  }
}

export class AccessNotFoundError extends AccessDomainError {
  constructor(message: string) {
    super(message);
    this.name = "AccessNotFoundError";
  }
}

export class AccessConflictError extends AccessDomainError {
  constructor(message: string) {
    super(message);
    this.name = "AccessConflictError";
  }
}
