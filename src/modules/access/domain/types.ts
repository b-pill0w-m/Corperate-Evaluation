export interface AccessRole {
  id: string;
  name: string;
}

export interface AccessBusinessUnit {
  id: string;
  name: string;
}

export interface AccessDivision {
  id: string;
  name: string;
  buId: string;
}

export interface AccessDepartment {
  id: string;
  name: string;
  divisionId: string;
  buId?: string;
}

export interface AccessPosition {
  id: string;
  name: string;
}

export interface AccessJobLevel {
  id: string;
  name: string;
  rank: number;
}

export interface AccessUser {
  id: string;
  name: string;
  email: string;
  roleIds: string[];
  /** Derived from department → division. */
  buId?: string;
  /** Derived from department. */
  divisionId?: string;
  positionId?: string;
  departmentId?: string;
  jobLevelId?: string;
}
