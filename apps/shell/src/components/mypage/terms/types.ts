export interface PolicyCategory {
  id: number;
  code: string;
  name: string;
  isEnable: boolean;
}

export interface PolicyListItem {
  id: number;
  title: string;
  enforcementDate: string | null;
}

export interface PolicyDetail {
  id: number;
  title: string;
  content: string | null;
  enforcementDate: string | null;
}

export interface PolicyHistory {
  categoryName: string;
  items: PolicyListItem[];
}
