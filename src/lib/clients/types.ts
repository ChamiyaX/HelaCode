export type AdminClientListItem = {
  id: string;
  name: string;
  email: string;
  phone: string;
  business: string;
  projectCount: number;
  latestProjectId: string | null;
  latestProjectReference: string | null;
  latestProjectName: string | null;
  createdAt: string;
};
