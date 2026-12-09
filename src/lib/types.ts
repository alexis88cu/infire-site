export type SourceRef = { title: string; url: string };
export type PublishStatus = 'draft' | 'published';

export interface Project {
  slug: string;
  projectName: string;
  address?: string;
  city?: string;
  state?: string;
  zipCode?: string;
  projectType?: string;
  sector?: string;
  deliveryStatus?: string;
  description?: string;
  systemsScope?: string;
  estimatedSprinklers?: number;
  featured?: boolean;
  tags?: string | string[];
  featuredImage?: string;
  galleryImages?: string[];
  gallery?: string[];
  seoTitle?: string;
  seoDescription?: string;
  narrative?: string;
  year?: number;
  publishStatus?: PublishStatus;
  publishedOnSite?: boolean;
  needsResearch?: boolean;
  sources?: SourceRef[];
  imageSources?: string[];
  createdAt?: string;
  updatedAt?: string;
  _id?: string;
}

export interface Article {
  slug: string;
  title: string;
  subtitle?: string;
  summary?: string;
  author?: string;
  publishDate?: string;
  category?: string;
  tags?: string | string[];
  readTime?: number;
  hook?: string;
  body?: string;
  takeaway?: string;
  featuredImage?: string;
  imageCredit?: string;
  imageCreditUrl?: string;
  seoTitle?: string;
  seoDescription?: string;
  featured?: boolean;
  sources?: SourceRef[];
  publishStatus?: PublishStatus;
  publishedOnSite?: boolean;
  newsletterSentAt?: string;
  createdAt?: string;
  updatedAt?: string;
  _id?: string;
}

export type SubscriberStatus = 'pending' | 'active' | 'cancelled' | 'expired' | 'suspended' | 'free' | 'unsubscribed';

export interface Subscriber {
  id: string;
  email: string;
  name: string;
  industry?: string;
  status: SubscriberStatus;
  paypalSubscriptionId?: string;
  paypalPlanId?: string;
  unsubscribeToken: string;
  createdAt: string;
  updatedAt: string;
  welcomeEmailSentAt?: string;
}

export function isPublicProject(project: { publishStatus?: string; publishedOnSite?: boolean }): boolean {
  if (project.publishStatus === 'draft') return false;
  if (project.publishedOnSite === false) return false;
  return true;
}

export function isPublicArticle(article: { publishStatus?: string; publishedOnSite?: boolean }): boolean {
  if (article.publishStatus === 'draft') return false;
  if (article.publishedOnSite === false) return false;
  return true;
}
