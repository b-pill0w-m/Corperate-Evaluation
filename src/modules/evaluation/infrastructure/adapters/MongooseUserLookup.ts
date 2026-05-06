import { MongooseUserRepository } from "@/modules/access/infrastructure/mongoose/access-control.repository";
import type { AccessUser } from "@/modules/access/domain/types";
import type { IUserLookup } from "../../application/ports/IUserLookup";

export class MongooseUserLookup implements IUserLookup {
  private readonly repo = new MongooseUserRepository();

  findById(id: string): Promise<AccessUser | null> {
    return this.repo.findById(id);
  }
}
