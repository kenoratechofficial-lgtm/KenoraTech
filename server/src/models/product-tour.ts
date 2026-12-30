import type { Tour, TourProject } from "@shared/product-tour";

export type PortfolioTourFields = Pick<TourProject, "title" | "description" | "category"> & {
  creatorNames?: string[];
  creatorName?: string;
  status?: TourProject["status"];
  updatedAt?: Date;
  tour?: Tour;
  tourUploads?: { imageId: string; createdAt: Date }[];
};
