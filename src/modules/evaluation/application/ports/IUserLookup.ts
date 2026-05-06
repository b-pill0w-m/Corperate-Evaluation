import type { AccessUser } from "@/modules/access/domain/types";

export interface IUserLookup {
  findById(id: string): Promise<AccessUser | null>;
}
