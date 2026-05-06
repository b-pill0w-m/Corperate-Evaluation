import { MongooseAudienceCheckerRepository } from "@/modules/access/infrastructure/mongoose/access-control.repository";
import { MongooseUserRepository } from "@/modules/access/infrastructure/mongoose/access-control.repository";
import type { IAudienceChecker } from "../../application/ports/IAudienceChecker";

export class MongooseAudienceChecker implements IAudienceChecker {
  private readonly checkerRepo = new MongooseAudienceCheckerRepository();
  private readonly userRepo = new MongooseUserRepository();

  async userMatchesAudience(
    userId: string,
    audience: { buIds: string[]; departmentIds: string[] }
  ): Promise<boolean> {
    const user = await this.userRepo.findById(userId);
    if (!user) return false;

    if (audience.departmentIds.length > 0 && user.departmentId) {
      if (audience.departmentIds.includes(user.departmentId)) {
        return true;
      }
    }

    if (audience.buIds.length > 0) {
      if (user.buId && audience.buIds.includes(user.buId)) {
        return true;
      }
      if (user.departmentId && !user.buId) {
        const chain = await this.checkerRepo.findDepartmentBuChain(user.departmentId);
        if (chain?.buId && audience.buIds.includes(chain.buId)) {
          return true;
        }
      }
    }

    return false;
  }
}
