export interface FieldProblem {
  field: string;
  message: string;
}

export class ValidationFailure extends Error {
  constructor(readonly problems: FieldProblem[]) {
    super(problems.map((problem) => problem.message).join(' '));
    this.name = 'ValidationFailure';
  }
}
