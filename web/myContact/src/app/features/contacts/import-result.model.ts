export interface ImportFailure {
  row: number;
  name: string;
  reasons: string[];
}

export interface ImportResult {
  imported: number;
  failed: ImportFailure[];
}
