export class HttpError extends Error {
  status: number;
  constructor(status: number, message: string) {
    super(message);
    this.status = status;
  }
}

export class PersistenceError extends Error {
  status = 503;
}

export class GitConflictError extends Error {
  constructor() {
    super('GitHub reported a conflict while saving.');
  }
}
