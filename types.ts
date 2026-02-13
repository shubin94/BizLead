
export interface BusinessLead {
  id: string;
  name: string;
  email: string | null;
  phone: string | null;
  website: string | null;
  address: string;
  rating?: number;
  reviews?: number;
  isClosed?: boolean;
}

export interface SearchFilters {
  keyword: string;
  country: string;
  state: string;
  city: string;
  hasWebsite: boolean;
  hasPhone: boolean;
  hasEmail: boolean;
}

export interface LocationData {
  [country: string]: {
    [state: string]: string[];
  };
}

export enum AppStatus {
  IDLE = 'IDLE',
  SEARCHING = 'SEARCHING',
  ERROR = 'ERROR',
  SUCCESS = 'SUCCESS'
}
