import type {
  AccessBusinessUnit,
  AccessDepartment,
  AccessDivision,
  AccessJobLevel,
  AccessPosition,
  AccessRole,
  AccessUser,
} from "../domain/types";

export interface IBusinessUnitRepository {
  list(): Promise<AccessBusinessUnit[]>;
  findById(id: string): Promise<AccessBusinessUnit | null>;
  create(input: { name: string; id?: string }): Promise<AccessBusinessUnit>;
  update(id: string, patch: { name: string }): Promise<AccessBusinessUnit | null>;
  delete(id: string): Promise<boolean>;
}

export interface IDivisionRepository {
  list(): Promise<AccessDivision[]>;
  findById(id: string): Promise<AccessDivision | null>;
  findByBuId(buId: string): Promise<AccessDivision[]>;
  create(input: { name: string; buId: string; id?: string }): Promise<AccessDivision>;
  update(id: string, patch: { name?: string; buId?: string }): Promise<AccessDivision | null>;
  delete(id: string): Promise<boolean>;
}

export interface IDepartmentRepository {
  list(): Promise<AccessDepartment[]>;
  findById(id: string): Promise<AccessDepartment | null>;
  findByDivisionId(divisionId: string): Promise<AccessDepartment[]>;
  create(input: { name: string; divisionId: string; id?: string }): Promise<AccessDepartment>;
  update(id: string, patch: { name?: string; divisionId?: string }): Promise<AccessDepartment | null>;
  delete(id: string): Promise<boolean>;
  countByDivisionId(divisionId: string): Promise<number>;
}

export interface IRoleRepository {
  list(): Promise<AccessRole[]>;
  findById(id: string): Promise<AccessRole | null>;
  create(input: { name: string; id?: string }): Promise<AccessRole>;
  update(id: string, patch: { name: string }): Promise<AccessRole | null>;
  delete(id: string): Promise<boolean>;
}

export interface IUserRepository {
  list(): Promise<AccessUser[]>;
  findById(id: string): Promise<AccessUser | null>;
  findByEmail(email: string): Promise<AccessUser | null>;
  create(input: {
    id?: string;
    name: string;
    email: string;
    roleIds: string[];
    positionId?: string;
    departmentId?: string;
    jobLevelId?: string;
  }): Promise<AccessUser>;
  update(
    id: string,
    patch: {
      name?: string;
      email?: string;
      roleIds?: string[];
      positionId?: string | null;
      departmentId?: string | null;
      jobLevelId?: string | null;
    }
  ): Promise<AccessUser | null>;
  delete(id: string): Promise<boolean>;
  countByDepartmentId(departmentId: string): Promise<number>;
  countByJobLevelId(jobLevelId: string): Promise<number>;
}

export interface IPositionRepository {
  list(): Promise<AccessPosition[]>;
  findById(id: string): Promise<AccessPosition | null>;
  create(input: { name: string; id?: string }): Promise<AccessPosition>;
  update(id: string, patch: { name: string }): Promise<AccessPosition | null>;
  delete(id: string): Promise<boolean>;
}

export interface IJobLevelRepository {
  list(): Promise<AccessJobLevel[]>;
  findById(id: string): Promise<AccessJobLevel | null>;
  create(input: { name: string; rank?: number; id?: string }): Promise<AccessJobLevel>;
  update(id: string, patch: { name?: string; rank?: number }): Promise<AccessJobLevel | null>;
  delete(id: string): Promise<boolean>;
}

/** Used by the audience checker to look up a user's department/division/BU chain. */
export interface IAudienceCheckerRepository {
  findUserById(id: string): Promise<AccessUser | null>;
  findDepartmentBuChain(
    departmentId: string
  ): Promise<{ divisionId?: string; buId?: string } | null>;
}
