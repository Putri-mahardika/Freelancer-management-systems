export type UserRole = 'admin' | 'client' | 'freelancer';
export type ProjectStatus = 'open' | 'in_progress' | 'completed' | 'cancelled';
export type ProposalStatus = 'pending' | 'accepted' | 'rejected' | 'withdrawn';
export type PaymentStatus = 'pending' | 'paid' | 'failed' | 'refunded' | 'withdrawn';
export type DeliveryStatus = 'submitted' | 'approved' | 'revision_requested';

export type User = {
  ID_User: string;
  Username: string;
  Email: string;
  Password: string;
  Role: UserRole;
  Phone: string | null;
  Address: string | null;
};

export type Project = {
  ID_Project: string;
  ID_User: string;
  Title: string;
  Desc: string;
  Budget: number;
  Deadline: string;
  Status: ProjectStatus;
};

export type Proposal = {
  ID_Proposal: string;
  ID_Project: string;
  ID_User: string;
  BidAmount: number;
  Duration: number;
  Status: ProposalStatus;
};

export type Payment = {
  ID_Payment: string;
  ID_Project: string;
  ID_User: string;
  Amount: number;
  PaymentDate: string;
  Status: PaymentStatus;
};

export type WorkDelivery = {
  ID_Delivery: string;
  ID_Project: string;
  ID_User: string;
  File: string;
  SubmissionDate: string;
  Status: DeliveryStatus;
};

export type Database = {
  public: {
    Tables: {
      Users: {
        Row: User;
        Insert: Omit<User, 'ID_User'> & { ID_User?: string };
        Update: Partial<Omit<User, 'ID_User'>>;
        Relationships: [];
      };
      Projects: {
        Row: Project;
        Insert: Omit<Project, 'ID_Project' | 'Status'> & {
          ID_Project?: string;
          Status?: ProjectStatus;
        };
        Update: Partial<Omit<Project, 'ID_Project'>>;
        Relationships: [];
      };
      Proposals: {
        Row: Proposal;
        Insert: Omit<Proposal, 'ID_Proposal' | 'Status'> & {
          ID_Proposal?: string;
          Status?: ProposalStatus;
        };
        Update: Partial<Omit<Proposal, 'ID_Proposal'>>;
        Relationships: [];
      };
      Payments: {
        Row: Payment;
        Insert: Omit<Payment, 'ID_Payment' | 'PaymentDate' | 'Status'> & {
          ID_Payment?: string;
          PaymentDate?: string;
          Status?: PaymentStatus;
        };
        Update: Partial<Omit<Payment, 'ID_Payment'>>;
        Relationships: [];
      };
      WorkDeliveries: {
        Row: WorkDelivery;
        Insert: Omit<WorkDelivery, 'ID_Delivery' | 'SubmissionDate' | 'Status'> & {
          ID_Delivery?: string;
          SubmissionDate?: string;
          Status?: DeliveryStatus;
        };
        Update: Partial<Omit<WorkDelivery, 'ID_Delivery'>>;
        Relationships: [];
      };
    };
    Views: Record<string, never>;
    Functions: Record<string, never>;
    Enums: Record<string, never>;
    CompositeTypes: Record<string, never>;
  };
};
