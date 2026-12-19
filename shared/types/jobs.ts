export type Job = {
  id: string;
  title: string;
  department: string;
  location: string;
  type: string;
  experience: string;
  salary: string;
  skills: string[];
  description: string;
  published: boolean;
  createdAt: string;
};

export type JobInput = Omit<Job, "id" | "createdAt">;
