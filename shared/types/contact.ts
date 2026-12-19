export type ContactSubmissionInput = {
  name: string;
  email: string;
  project: string;
  message: string;
};

export type ContactSubmission = ContactSubmissionInput & {
  id: string;
  createdAt: string;
};
