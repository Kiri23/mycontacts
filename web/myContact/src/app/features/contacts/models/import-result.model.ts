export interface ImportFailure {
  row: number;
  name: string;
  reasons: string[];
}

export interface ImportResult {
  added: number;
  updated: number;
  failed: ImportFailure[];
}
