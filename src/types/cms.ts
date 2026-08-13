import type {
  StudioService,
  WebsiteDemo,
  WebsitePackage,
  WebsiteProject,
} from "@/types/content";

export const enquiryStatuses = [
  "New",
  "Contacted",
  "In Progress",
  "Completed",
  "Archived",
] as const;

export type EnquiryStatus = (typeof enquiryStatuses)[number];

export type Enquiry = {
  id: string;
  name: string;
  email: string;
  phone: string;
  business: string;
  websiteType: string;
  package: string;
  demo: string;
  project?: string;
  budget: string;
  message: string;
  date: string;
  status: EnquiryStatus;
};

export type ActivityItem = {
  id: string;
  at: string;
  action: string;
  entity: string;
  summary: string;
};

export type AboutContent = {
  name: string;
  role: string;
  headline: string;
  basedIn: string;
  portrait: string;
  portraitAlt: string;
  availability: string;
  whatIDo: string;
  careAbout: string;
  biography: string;
  lead: string;
  body: string;
  personal: string;
  beyondWebTitle: string;
  beyondWebLead: string;
  beyondWebItems: string[];
  skillGroups: {
    id: string;
    label: string;
    summary: string;
    items: string[];
  }[];
  technologies: string[];
  experience: {
    date: string;
    role: string;
    company: string;
    description: string;
  }[];
};

export type SocialLinks = {
  facebook: string;
  instagram: string;
  linkedin: string;
  github: string;
  whatsapp: string;
};

export type CmsSettings = {
  studioEmail: string;
};

export type CmsStore = {
  projects: WebsiteProject[];
  demos: WebsiteDemo[];
  packages: WebsitePackage[];
  services: StudioService[];
  about: AboutContent;
  social: SocialLinks;
  settings: CmsSettings;
  enquiries: Enquiry[];
  activity: ActivityItem[];
};

export type DashboardPayload = {
  totals: {
    projects: number;
    demos: number;
    packages: number;
    enquiries: number;
    featuredProjects: number;
    newEnquiries: number;
  };
  featuredProjects: WebsiteProject[];
  recentActivity: ActivityItem[];
  recentEnquiries: Enquiry[];
};
