
export interface Module {
  id: number;
  titre: string;
  description: string;
  ordre: number;
  actif: boolean;
}

export interface ModuleRequest {
  titre: string;
  description: string;
}
