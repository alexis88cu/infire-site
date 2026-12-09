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
  /** SHA-256 of a one-time sign-in token. Never send this to the browser. */
  loginTokenHash?: string;
  loginTokenExpiresAt?: string;
  lastLoginAt?: string;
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

export interface TrainingQuestion {
  id: string;
  /** NFPA standard id, for example "13", "13R", "88A". */
  standard: string;
  /** Edition year the question and explanation are based on. */
  edition: number;
  question: string;
  options: string[];
  correctIndex: number;
  explanation: string;
  /** Optional. Only when it was checked in that edition. */
  section?: string;
  active: boolean;
  /** Months ("YYYY-MM") this question is assigned to. Questions without monthOnly are also part of the general bank used by the automatic monthly selection. */
  months: string[];
  /** true = only used in the months listed in `months` (never in the automatic selection). */
  monthOnly?: boolean;
  createdAt?: string;
  updatedAt?: string;
}
