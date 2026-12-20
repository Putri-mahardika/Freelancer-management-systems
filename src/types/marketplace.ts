import type {
  Payment,
  Project,
  Proposal,
  UserRole,
  WorkDelivery,
} from './database';

export interface ProjectWithOwner extends Project {
  OwnerUsername: string;
  OwnerRole: string;
  ProposalCount?: number;
  HasPaid?: boolean;
  DeliveryCount?: number;
}

export interface ProposalWithUser extends Proposal {
  FreelancerUsername: string;
  FreelancerEmail: string;
}

export interface PaymentWithDetails extends Payment {
  ProjectTitle: string;
  PayerUsername: string;
}

export interface WorkDeliveryWithUser extends WorkDelivery {
  FreelancerUsername: string;
}

export interface ProjectDetailBundle {
  project: ProjectWithOwner;
  proposals: ProposalWithUser[];
  payments: PaymentWithDetails[];
  deliveries: WorkDeliveryWithUser[];
}

export interface FreelancerEarningItem {
  ID_Project: string;
  ProjectTitle: string;
  Amount: number;
  PaymentDate: string;
  DeliveryApproved: boolean;
  Withdrawn: boolean;
  WithdrawnDate: string | null;
}

export interface FreelancerBalanceSummary {
  availableBalance: number;
  withdrawnTotal: number;
  items: FreelancerEarningItem[];
}

export interface DemoSeedAccount {
  label: string;
  username: string;
  email: string;
  password: string;
  role: UserRole;
  description: string;
}

export const DEMO_SEED_ACCOUNTS: DemoSeedAccount[] = [
  {
    label: 'As Client (Andi)',
    username: 'client_andi',
    email: 'andi@client.local',
    password: 'Password123!',
    role: 'client',
    description: 'Pemilik 2 proyek seed (open & completed)',
  },
  {
    label: 'As Client (Sinta)',
    username: 'client_sinta',
    email: 'sinta@client.local',
    password: 'Password123!',
    role: 'client',
    description: 'Pemilik proyek Redesign UI/UX Kasir',
  },
  {
    label: 'As Freelancer (Budi)',
    username: 'freelancer_budi',
    email: 'budi@freelancer.local',
    password: 'Password123!',
    role: 'freelancer',
    description: 'Mode Freelancer untuk eksplorasi & cari proyek',
  },
  {
    label: 'As Freelancer (Dewi)',
    username: 'freelancer_dewi',
    email: 'dewi@freelancer.local',
    password: 'Password123!',
    role: 'freelancer',
    description: 'Mode Freelancer kedua dari data seed',
  },
  {
    label: 'Admin Marketplace',
    username: 'admin_marketplace',
    email: 'admin@marketplace.local',
    password: 'Password123!',
    role: 'admin',
    description: 'Akses penuh kelola/hapus user & semua proyek',
  },
];
