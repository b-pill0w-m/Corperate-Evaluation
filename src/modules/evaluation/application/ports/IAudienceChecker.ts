export interface IAudienceChecker {
  /** True if the user (by id) matches the given BU or department audience. */
  userMatchesAudience(
    userId: string,
    audience: { buIds: string[]; departmentIds: string[] }
  ): Promise<boolean>;
}
