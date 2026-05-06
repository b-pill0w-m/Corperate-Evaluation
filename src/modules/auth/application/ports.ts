export interface ISessionRepository {
  create(userId: string): Promise<string>;
  getUserId(token: string): Promise<string | null>;
  delete(token: string): Promise<void>;
}
